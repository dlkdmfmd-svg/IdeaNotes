import { supabase } from './lib/supabase.js';
import { checked, useCloudRows } from './useCloudRows.js';

export const MAX_CATEGORIES = 11;

function normalizeCategory(row) {
  return { ...row, isDefault: !!row.is_default };
}

async function readCategories(uid) {
  const rows = await checked(supabase.from('categories').select('*').eq('user_id', uid)
    .order('is_default', { ascending: false }).order('created_at').order('id'));
  return rows.map(normalizeCategory);
}

export function useCategories(currentUser) {
  const uid = currentUser.user.id;
  const { rows, status, change } = useCloudRows(uid, readCategories);

  async function addCategory({ name, color }) {
    if (rows.length >= MAX_CATEGORIES || !name.trim()) throw new Error('Invalid category');
    const row = await checked(supabase.from('categories')
      .insert({ user_id: uid, name: name.trim(), color, is_default: false })
      .select('*').single());
    change(prev => [...prev.filter(c => c.id !== row.id), normalizeCategory(row)]);
  }

  async function renameCategory(id, name, color) {
    const row = await checked(supabase.from('categories').update({ name: name.trim(), color })
      .eq('id', id).eq('user_id', uid).select('*').single());
    change(prev => prev.map(c => c.id === id ? normalizeCategory(row) : c));
  }

  async function deleteCategory(id) {
    await checked(supabase.from('categories').delete().eq('user_id', uid)
      .eq('id', id).eq('is_default', false).select('id').single());
    change(prev => prev.filter(c => c.id !== id));
  }

  return { categories: rows, status, addCategory, renameCategory, deleteCategory };
}
