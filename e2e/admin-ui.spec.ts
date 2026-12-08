import { expect, test } from '@playwright/test';
import { MENTION_VALUES } from '@diplome/api-client';

const canonicalMentions = MENTION_VALUES;

const stats = {
  total: 1284,
  valid: 1284,
  revoked: 7,
  replaced: 3,
  signed: 1252,
  unsigned: 32,
  generated: 1196,
};

const diplomas = {
  content: [
    {
      id: 1,
      numero: 'DIP-2026-001284',
      documentId: 'doc_8f42a9c1e014',
      typeCode: 'ING',
      typeDescription: 'Génie informatique',
      matricule: 'MAT-2024007',
      nom: 'Aïssatou Ngo Bakari',
      session: 'Septembre 2026',
      mention: canonicalMentions[3],
      anneeDelivrance: '2026-09-30',
      status: 'VALID',
      revision: 1,
      signed: true,
      done: true,
      signedAt: '2026-12-06T10:18:00.000Z',
      deleted: false,
    },
    {
      id: 2,
      numero: 'DIP-2026-001283',
      documentId: 'doc_7c19b4d2a803',
      typeCode: 'ING',
      typeDescription: 'Génie civil',
      matricule: 'MAT-2023114',
      nom: 'Samuel Moussa',
      session: 'Juillet 2026',
      mention: canonicalMentions[2],
      anneeDelivrance: '2026-07-31',
      status: 'VALID',
      revision: 1,
      signed: false,
      done: false,
      signedAt: null,
      deleted: false,
    },
  ],
  page: 0,
  size: 3,
  totalElements: 2,
  totalPages: 1,
  first: true,
  last: true,
};

const diplomaDetail = {
  ...diplomas.content[0],
  typeDiplome: { id: 1, code: 'ING', description: 'Génie informatique' },
  parcours: {
    id: 1,
    specialite: {
      id: 1,
      code: 'GI',
      intitule: 'Génie informatique',
      departement: {
        id: 1,
        code: 'INFO',
        intitule: 'Informatique et Télécommunications',
      },
    },
    typeDiplome: { id: 1, code: 'ING', description: 'Génie informatique' },
  },
  etudiant: {
    id: 1,
    matricule: 'MAT-2024007',
    nom: 'Aïssatou Ngo Bakari',
    dateDeNaissance: '2002-04-14',
    lieuDeNaissance: 'Maroua',
  },
  keyId: 'ENSP-ROOT-2026',
  deletedAt: null,
};

const users = {
  content: [
    {
      id: 1,
      username: 'hamadou.bello',
      email: 'hamadou.bello@ensp-maroua.test',
      locked: false,
      activated: true,
      role: 'ADMIN',
      deleted: false,
      deletedAt: null,
    },
    {
      id: 2,
      username: 'mireille.talla',
      email: 'mireille.talla@ensp-maroua.test',
      locked: true,
      activated: true,
      role: 'ISSUER',
      deleted: false,
      deletedAt: null,
    },
  ],
  page: 0,
  size: 50,
  totalElements: 2,
  totalPages: 1,
  first: true,
  last: true,
};

const students = {
  content: [
    {
      id: 1,
      matricule: 'MAT-2024007',
      nom: 'Aïssatou Ngo Bakari',
      dateDeNaissance: '2002-04-14',
      lieuDeNaissance: 'Maroua',
      deleted: false,
    },
  ],
  page: 0,
  size: 100,
  totalElements: 1,
  totalPages: 1,
  first: true,
  last: true,
};

const references = [
  {
    id: 1,
    code: 'INFO',
    label: 'Informatique et Télécommunications',
    departementId: 1,
    specialiteId: 1,
    typeDiplomeId: 1,
    deleted: false,
  },
  {
    id: 2,
    code: 'GC',
    label: 'Génie civil',
    departementId: 2,
    specialiteId: 2,
    typeDiplomeId: 2,
    deleted: false,
  },
];

async function mockAdminApi(
  page: import('@playwright/test').Page,
  onCreate?: (payload: Record<string, unknown>) => void,
  onReferenceMutation?: (mutation: {
    method: string;
    path: string;
    payload: Record<string, unknown> | null;
  }) => void,
): Promise<void> {
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/diplomes/stats') return route.fulfill({ json: stats });
    if (path === '/api/diplomes/options') {
      return route.fulfill({
        json: {
          types: [{ id: 1, code: 'ING', description: 'Ingénieur de conception' }],
          departements: [
            { id: 1, code: 'INFO', intitule: 'Informatique et Télécommunications' },
          ],
          specialites: [{ id: 1, code: 'GI', intitule: 'Génie informatique' }],
          parcours: [
            {
              id: 1,
              specialite: {
                id: 1,
                code: 'GI',
                intitule: 'Génie informatique',
                departement: {
                  id: 1,
                  code: 'INFO',
                  intitule: 'Informatique et Télécommunications',
                },
              },
              typeDiplome: { id: 1, code: 'ING', description: 'Ingénieur de conception' },
            },
          ],
          mentions: canonicalMentions,
        },
      });
    }
    if (path === '/api/diplomes/1/history') {
      return route.fulfill({
        json: [
          {
            oldStatus: null,
            newStatus: 'VALID',
            reason: 'Signature initiale après délibération',
            changedBy: 'admin.ensp',
            changedAt: '2026-12-06T10:18:00.000Z',
          },
        ],
      });
    }
    if (path === '/api/diplomes/1') return route.fulfill({ json: diplomaDetail });
    if (path === '/api/diplomes') {
      if (route.request().method() === 'POST') {
        onCreate?.(route.request().postDataJSON());
        return route.fulfill({ json: diplomaDetail });
      }
      return route.fulfill({ json: diplomas });
    }
    if (path === '/api/admin/utilisateurs') return route.fulfill({ json: users });
    if (path === '/api/etudiants') return route.fulfill({ json: students });
    if (
      route.request().method() !== 'GET' &&
      /^\/api\/(departements|specialites|types-diplomes|parcours)(?:\/\d+)?(?:\/restore)?$/.test(
        path,
      )
    ) {
      const rawBody = route.request().postData();
      const payload = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : null;
      onReferenceMutation?.({
        method: route.request().method(),
        path,
        payload,
      });
      if (route.request().method() === 'DELETE') {
        return route.fulfill({ status: 204 });
      }
      return route.fulfill({
        status: route.request().method() === 'POST' && !path.endsWith('/restore') ? 201 : 200,
        json: {
          id: 3,
          code: payload?.code ?? 'REST',
          label: payload?.intitule ?? payload?.description ?? 'Référentiel restauré',
          deleted: false,
        },
      });
    }
    if (
      path === '/api/departements' ||
      path === '/api/specialites' ||
      path === '/api/types-diplomes' ||
      path === '/api/parcours'
    ) {
      return route.fulfill({ json: references });
    }
    return route.fulfill({ status: 404, json: { error: `No mock for ${path}` } });
  });
}

test('renders the redesigned dashboard and mobile navigation', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('diplome.admin.token', 'test-token');
    sessionStorage.setItem('diplome.admin.username', 'hamadou.bello');
  });
  await mockAdminApi(page);

  await page.goto('/admin/');
  await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible();
  await expect(
    page.getByLabel('Indicateurs du registre').getByText('1 284', { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'DIP-2026-001284' })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const menuButton = page.getByRole('button', { name: 'Ouvrir le menu de navigation' });
  await menuButton.click();
  await expect(page.getByLabel('Navigation principale')).toHaveClass(/is-open/);
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Navigation principale')).not.toHaveClass(/is-open/);
});

test('renders the converted administration routes without page overflow', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('diplome.admin.token', 'test-token');
    sessionStorage.setItem('diplome.admin.username', 'hamadou.bello');
  });
  await mockAdminApi(page);
  await page.setViewportSize({ width: 390, height: 844 });

  const routes: Array<[string, string]> = [
    ['/admin/diplomes', 'Diplômes'],
    ['/admin/diplomes/nouveau', 'Nouveau diplôme'],
    ['/admin/diplomes/1', 'Aïssatou Ngo Bakari'],
    ['/admin/utilisateurs', 'Utilisateurs'],
    ['/admin/referentiels', 'Référentiels et étudiants'],
    ['/admin/registre', 'Registre et clés'],
  ];

  for (const [path, heading] of routes) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
        ),
      )
      .toBe(true);
  }
});

test('creates, edits and deletes reference data through the administrative forms', async ({
  page,
}) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('diplome.admin.token', 'test-token');
    sessionStorage.setItem('diplome.admin.username', 'hamadou.bello');
  });
  const referenceMutations: Array<{
    method: string;
    path: string;
    payload: Record<string, unknown> | null;
  }> = [];
  await mockAdminApi(page, undefined, (mutation) => referenceMutations.push(mutation));

  await page.goto('/admin/referentiels');

  const departmentCard = page
    .locator('.reference-card')
    .filter({ has: page.getByRole('heading', { name: 'Départements', exact: true }) });
  await departmentCard.getByRole('button', { name: 'Ajouter' }).click();
  await expect(page.getByRole('heading', { name: 'Nouveau département' })).toBeVisible();
  await page.getByLabel('Code').fill('MATH');
  await page.getByLabel('Intitulé').fill('Mathématiques et Informatique');
  await page.getByRole('button', { name: 'Créer', exact: true }).click();
  await expect(page.getByText('Référentiel créé.')).toBeVisible();

  const specialtyCard = page
    .locator('.reference-card')
    .filter({ has: page.getByRole('heading', { name: 'Spécialités', exact: true }) });
  await specialtyCard.getByRole('button', { name: 'Modifier' }).first().click();
  await expect(page.getByRole('heading', { name: 'Modifier la spécialité' })).toBeVisible();
  await page.getByLabel('Code').fill('GCI');
  await page.getByLabel('Intitulé').fill('Génie civil industriel');
  await page.getByLabel('Département').selectOption('1');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Référentiel modifié.')).toBeVisible();

  const typeCard = page
    .locator('.reference-card')
    .filter({ has: page.getByRole('heading', { name: 'Types de diplômes', exact: true }) });
  await typeCard.getByRole('button', { name: 'Ajouter' }).click();
  await expect(page.getByRole('heading', { name: 'Nouveau type de diplôme' })).toBeVisible();
  await page.getByLabel('Code').fill('LIC');
  await page.getByLabel('Description').fill('Licence professionnelle');
  await page.getByRole('button', { name: 'Créer', exact: true }).click();
  await expect(page.getByText('Référentiel créé.')).toBeVisible();

  const parcoursCard = page
    .locator('.reference-card')
    .filter({ has: page.getByRole('heading', { name: 'Parcours', exact: true }) });
  await parcoursCard.getByRole('button', { name: 'Ajouter' }).click();
  await expect(page.getByRole('heading', { name: 'Nouveau parcours' })).toBeVisible();
  await page.getByLabel('Spécialité').selectOption('1');
  await page.getByLabel('Type de diplôme').selectOption('1');
  await page.getByRole('button', { name: 'Créer', exact: true }).click();
  await expect(page.getByText('Référentiel créé.')).toBeVisible();

  await parcoursCard.getByRole('button', { name: 'Modifier' }).first().click();
  await expect(page.getByRole('heading', { name: 'Modifier le parcours' })).toBeVisible();
  await page.getByLabel('Type de diplôme').selectOption('2');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Référentiel modifié.')).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept('Référentiel de test'));
  await departmentCard.getByRole('button', { name: 'Supprimer' }).first().click();

  await expect
    .poll(() => referenceMutations.length)
    .toBe(6);
  expect(referenceMutations).toEqual([
    {
      method: 'POST',
      path: '/api/departements',
      payload: { code: 'MATH', intitule: 'Mathématiques et Informatique' },
    },
    {
      method: 'PUT',
      path: '/api/specialites/1',
      payload: { code: 'GCI', intitule: 'Génie civil industriel', departementId: 1 },
    },
    {
      method: 'POST',
      path: '/api/types-diplomes',
      payload: { code: 'LIC', description: 'Licence professionnelle' },
    },
    {
      method: 'POST',
      path: '/api/parcours',
      payload: { specialiteId: 1, typeDiplomeId: 1 },
    },
    {
      method: 'PUT',
      path: '/api/parcours/1',
      payload: { specialiteId: 1, typeDiplomeId: 2 },
    },
    {
      method: 'DELETE',
      path: '/api/departements/1',
      payload: null,
    },
  ]);
});

test('submits the canonical mention selected from the API options', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('diplome.admin.token', 'test-token');
    sessionStorage.setItem('diplome.admin.username', 'hamadou.bello');
  });
  let submittedPayload: Record<string, unknown> | null = null;
  await mockAdminApi(page, (payload) => {
    submittedPayload = payload;
  });

  await page.goto('/admin/diplomes/nouveau');

  const mentionSelect = page.getByLabel('Mention');
  const mentionOptions = await mentionSelect.locator('option').evaluateAll((options) =>
    options.map((option) => ({
      label: option.textContent?.trim(),
      value: (option as HTMLOptionElement).value,
    })),
  );
  expect(mentionOptions).toEqual([
    { label: '— Choisir une mention —', value: '' },
    ...canonicalMentions.map((mention) => ({ label: mention, value: mention })),
  ]);

  await page.getByLabel('Numéro du diplôme').fill('DIP-2026-001285');
  await page.getByLabel('Type de diplôme').selectOption({ label: 'Ingénieur de conception' });
  await page
    .getByLabel('Parcours')
    .selectOption({
      label:
        'Informatique et Télécommunications / Génie informatique — Ingénieur de conception',
    });
  await page.getByLabel('Session').fill('Septembre 2026');
  await mentionSelect.selectOption(canonicalMentions[2]);
  await page.getByLabel('Matricule').fill('MAT-2024007');
  await page.getByLabel('Nom complet').fill('Aïssatou Ngo Bakari');
  await page.getByLabel('Date de naissance').fill('2002-04-14');
  await page.getByLabel('Lieu de naissance').fill('Maroua');
  await page.getByRole('button', { name: 'Créer le brouillon' }).click();

  await expect(page).toHaveURL(/\/admin\/diplomes\/1$/);
  expect(submittedPayload).toMatchObject({
    mention: 'Bien / Second Class Hons. Lower Division',
  });
});
