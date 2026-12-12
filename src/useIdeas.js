import { supabase } from './lib/supabase.js';
import { checked, useCloudRows } from './useCloudRows.js';

function normalize(row, categoryIds) {
  return {
    id: row.id, title: row.title, body: row.body ?? '', source: row.source ?? '',
    createdAt: row.created_at, updatedAt: row.updated_at, isDemo: !!row.is_demo,
    categoryIds: categoryIds ?? row.idea_categories.map(link => link.category_id),
  };
}

async function readIdeas(uid) {
  const rows = await checked(supabase.from('ideas')
    .select('*, idea_categories(category_id)').eq('user_id', uid)
    .order('created_at', { ascending: false }).order('id'));
  return rows.map(row => normalize(row));
}

function fields({ title, body, source }) {
  return { title: title.trim(), body: (body ?? '').trim(),
    source: (source ?? '').trim(), is_demo: false };
}

export function useIdeas(currentUser) {
  const uid = currentUser.user.id;
  const { rows, status, change, refresh } = useCloudRows(uid, readIdeas);

  function insertLinks(id, ids) {
    if (!ids.length) return;
    return checked(supabase.from('idea_categories').insert(ids.map(category_id => ({
      user_id: uid, idea_id: id, category_id,
    }))));
  }

  function deleteRow(id) {
    return checked(supabase.from('ideas').delete().eq('user_id', uid)
      .eq('id', id).select('id').single());
  }

  async function addIdea(values) {
    const ids = [...new Set(values.categoryIds)];
    const row = await checked(supabase.from('ideas')
      .insert({ ...fields(values), user_id: uid }).select('*').single());
    try {
      await insertLinks(row.id, ids);
    } catch (error) {
      // Не оставляем новую карточку без выбранных категорий.
      try { await deleteRow(row.id); }
      catch { await refresh(); throw new Error('partial'); }
      throw error;
    }
    change(prev => [normalize(row, ids), ...prev.filter(x => x.id !== row.id)]);
  }

  async function updateIdea(id, values) {
    const ids = [...new Set(values.categoryIds)];
    const links = await checked(supabase.from('idea_categories').select('category_id')
      .eq('user_id', uid).eq('idea_id', id));
    const previous = links.map(link => link.category_id);
    const added = ids.filter(cid => !previous.includes(cid));
    const removed = previous.filter(cid => !ids.includes(cid));
    const row = await checked(supabase.from('ideas').update(fields(values))
      .eq('id', id).eq('user_id', uid).select('*').single());
    try {
      await insertLinks(id, added);
      if (removed.length) {
        await checked(supabase.from('idea_categories').delete()
          .eq('user_id', uid).eq('idea_id', id).in('category_id', removed));
      }
    } catch {
      await refresh();
      throw new Error('partial');
    }
    change(prev => prev.map(x => x.id === id ? normalize(row, ids) : x));
  }

  async function removeIdea(id) {
    await deleteRow(id);
    change(prev => prev.filter(x => x.id !== id));
  }

  function removeCategoryIdFromAllIdeas(id) {
    change(prev => prev.map(x => ({ ...x, categoryIds: x.categoryIds.filter(cid => cid !== id) })));
  }

  return { ideas: rows, status, addIdea, updateIdea, removeIdea, removeCategoryIdFromAllIdeas };
}
