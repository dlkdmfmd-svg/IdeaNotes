import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, beforeEach, afterEach, test, expect } from 'vitest';
import { resetStore } from './setup';
import { Catalog } from '../App.jsx';

beforeEach(() => {
  resetStore();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function savedIdeas() {
  const { supabase } = await import('@/lib/supabase.js');
  const { data, error } = await supabase.from('ideas').select('*');
  expect(error).toBeNull();
  return data;
}

async function openForm() {
  const user = userEvent.setup();
  render(<Catalog />);
  const add = await screen.findByText('Добавить первую идею');
  fireEvent.click(add);
  const title = await screen.findByLabelText(/название/i);
  const save = screen.getByRole('button', { name: 'Сохранить' });
  return { user, title, save };
}

test('созданная идея сохраняется и появляется в каталоге', async () => {
  const { user, title, save } = await openForm();
  await user.type(title, 'Моя первая идея');
  await user.type(screen.getByLabelText(/описание/i), 'Описание моей идеи');
  await user.click(save);

  expect(await screen.findByRole('button', { name: 'Открыть идею «Моя первая идея»' }))
    .toBeInTheDocument();
  expect(screen.getByText('1 идея')).toBeInTheDocument();
  expect(await savedIdeas()).toEqual([
    expect.objectContaining({
      title: 'Моя первая идея',
      body: 'Описание моей идеи',
      user_id: 'test-user-1',
    }),
  ]);
});

test('название из пробелов не позволяет сохранить идею', async () => {
  const { user, title, save } = await openForm();
  await user.type(title, '     ');
  await user.tab();
  expect(screen.getByText('Название обязательно — без него идею не сохранить.'))
    .toBeInTheDocument();
  expect(save).toBeDisabled();
  // Проверяем также защиту внутри обработчика отправки формы.
  fireEvent.submit(title.closest('form'));
  expect(title).toBeInTheDocument();
  expect(await savedIdeas()).toEqual([]);
});
