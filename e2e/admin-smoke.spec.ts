import { expect, test } from '@playwright/test';

test('displays the administrative login', async ({ page }) => {
  await page.goto('/admin/login');
  await expect(page.getByRole('heading', { name: 'Administration des diplômes' })).toBeVisible();
  await expect(page.getByLabel('Nom d’utilisateur', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Mot de passe', { exact: true })).toBeVisible();
});
