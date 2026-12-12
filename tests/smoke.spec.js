import { test, expect } from '@playwright/test';

test('создание, отображение, сохранение после reload, удаление', async ({ page }) => {
  const TEST_EMAIL = process.env.SMOKE_TEST_EMAIL;
  const TEST_PASSWORD = process.env.SMOKE_TEST_PASSWORD;

  if (!TEST_EMAIL || !TEST_PASSWORD) {
    throw new Error('SMOKE_TEST_EMAIL и SMOKE_TEST_PASSWORD должны быть заданы');
  }

  const uniqueTitle = `Smoke-тест ${Date.now()}`;

  await page.goto('./');

  // ─── 1. Вход в тестовый аккаунт ────────────────────────────
  // AuthScreen загружается в режиме «Вход» по умолчанию
  await page.getByLabel('Email').fill(TEST_EMAIL);
  await page.getByLabel('Пароль').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Войти' }).click();

  // Ждём загрузки каталога
  await expect(page.getByRole('button', { name: 'Новая идея' })).toBeVisible({ timeout: 15000 });

  try {
    // ─── 2. Создание идеи ──────────────────────────────────────
    await page.getByRole('button', { name: 'Новая идея' }).click();
    await page.getByLabel('Название').fill(uniqueTitle);
    await page.getByLabel('Описание').fill('Текст тестовой идеи для smoke-теста');
    await page.getByRole('button', { name: 'Сохранить', exact: true }).click();

    // Модалка закрылась
    await expect(page.getByRole('button', { name: 'Сохранить', exact: true })).toBeHidden({ timeout: 5000 });

    // ─── 3. Проверка появления в каталоге ──────────────────────
    const card = page.getByRole('button', {
      name: new RegExp(`^Открыть идею «${uniqueTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}»$`),
    });
    await expect(card).toBeVisible({ timeout: 5000 });

    // ─── 4. Сохранение после reload ───────────────────────────
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(card).toBeVisible({ timeout: 10000 });

    // ─── 5. Удаление идеи ─────────────────────────────────────
    await card.click();

    // Модалка идеи → кнопка «Удалить»
    await page.getByRole('button', { name: 'Удалить' }).click();

    // Диалог подтверждения (AlertDialog / role="alertdialog") → кнопка «Удалить»
    await page.getByRole('alertdialog').getByRole('button', { name: 'Удалить', exact: true }).click();

    await expect(card).toBeHidden({ timeout: 5000 });
  } finally {
    // Повторная попытка удаления, если основной путь не сработал
    try {
      await page.goto('./');
      await expect(page.getByRole('button', { name: 'Новая идея' })).toBeVisible({ timeout: 15000 });

      const retryCard = page.getByRole('button', {
        name: new RegExp(`^Открыть идею «${uniqueTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}»$`),
      });
      await retryCard.waitFor({ state: 'visible', timeout: 3000 });
      await retryCard.click();

      await page.getByRole('button', { name: 'Удалить' }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: 'Удалить', exact: true }).click();
      await expect(retryCard).toBeHidden({ timeout: 5000 });
    } catch {
      // Тестовая идея могла быть удалена вручную или не создана
    }
  }
});
