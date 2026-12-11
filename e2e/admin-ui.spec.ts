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
  onStudentMutation?: (mutation: {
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
          departements: [{ id: 1, code: 'INFO', intitule: 'Informatique et Télécommunications' }],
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
    if (path === '/api/diplomes/2') {
      return route.fulfill({
        json: {
          ...diplomaDetail,
          ...diplomas.content[1],
          numero: 'DIP-2026-001283',
          signed: false,
          done: false,
          signedAt: null,
          keyId: null,
          etudiant: {
            ...diplomaDetail.etudiant,
            id: 2,
            matricule: 'MAT-2023114',
            nom: 'Samuel Moussa',
          },
        },
      });
    }
    if (path === '/api/diplomes') {
      if (route.request().method() === 'POST') {
        onCreate?.(route.request().postDataJSON());
        return route.fulfill({ json: diplomaDetail });
      }
      return route.fulfill({ json: diplomas });
    }
    if (path === '/api/generate/qr' && route.request().method() === 'POST') {
      return route.fulfill({
        status: 200,
        headers: {
          'Content-Type': 'application/zip',
          'Content-Disposition': 'attachment; filename="qrcodes-2026.zip"',
        },
        body: 'archive',
      });
    }
    if (path === '/api/admin/utilisateurs') return route.fulfill({ json: users });
    if (path === '/api/etudiants') return route.fulfill({ json: students });
    if (path === '/api/etudiants/1' && route.request().method() === 'PUT') {
      const payload = route.request().postDataJSON() as Record<string, unknown>;
      onStudentMutation?.({
        method: route.request().method(),
        path,
        payload,
      });
      return route.fulfill({
        json: {
          ...students.content[0],
          ...payload,
        },
      });
    }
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
    ['/admin/diplomes/1', 'Aïssatou Ngo Bakari'],
    ['/admin/utilisateurs', 'Utilisateurs'],
    ['/admin/referentiels', 'Référentiels'],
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

  await page.goto('/admin/diplomes/nouveau');
  await expect(page.getByRole('heading', { name: 'Diplômes', level: 1 })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Nouveau diplôme' })).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    )
    .toBe(true);
});

test('exports QR codes for a selected delivery year', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('diplome.admin.token', 'test-token');
    sessionStorage.setItem('diplome.admin.username', 'hamadou.bello');
  });
  await mockAdminApi(page);
  await page.goto('/admin/diplomes');

  await page.getByRole('button', { name: 'Exporter les QR' }).click();
  const exportDialog = page.getByRole('dialog', { name: 'Exporter les QR codes' });
  await expect(exportDialog).toBeVisible();

  const yearInput = exportDialog.getByRole('spinbutton', { name: 'Année de délivrance' });
  await expect(yearInput).toBeFocused();
  await yearInput.fill('2026');

  const archiveRequest = page.waitForRequest(
    (request) =>
      request.method() === 'POST' &&
      new URL(request.url()).pathname === '/api/generate/qr' &&
      new URL(request.url()).searchParams.get('year') === '2026',
  );
  await exportDialog.getByRole('button', { name: 'Exporter l’année 2026' }).click();

  await archiveRequest;
  await expect(exportDialog).not.toBeVisible();
  await expect(page.getByText('Archive des QR codes de 2026 téléchargée.')).toBeVisible();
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

  await page.goto('/admin/referentiels/departements');

  await page.getByRole('button', { name: 'Ajouter un département' }).click();
  const departmentDialog = page.getByRole('dialog', { name: 'Nouveau département' });
  await expect(departmentDialog).toHaveAttribute('aria-modal', 'true');
  await departmentDialog.getByLabel('Code').fill('MATH');
  await departmentDialog.getByLabel('Intitulé (français)').fill('Mathématiques et Informatique');
  await departmentDialog.getByLabel('Intitulé (anglais)').fill('Mathematics and Computer Science');
  await departmentDialog.getByRole('button', { name: 'Créer', exact: true }).click();
  await expect(page.getByText('Référentiel créé.')).toBeVisible();

  await page.getByRole('link', { name: /Spécialités/ }).click();
  await page.getByRole('button', { name: 'Modifier' }).first().click();
  const specialtyDialog = page.getByRole('dialog', { name: 'Modifier la spécialité' });
  await expect(specialtyDialog).toBeVisible();
  await specialtyDialog.getByLabel('Code').fill('GCI');
  await specialtyDialog.getByLabel('Intitulé (français)').fill('Génie civil industriel');
  await specialtyDialog.getByLabel('Intitulé (anglais)').fill('Industrial Civil Engineering');
  await specialtyDialog.getByLabel('Département').selectOption('1');
  await specialtyDialog.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Référentiel modifié.')).toBeVisible();

  await page.getByRole('link', { name: /Types de diplômes/ }).click();
  await page.getByRole('button', { name: 'Ajouter un type de diplôme' }).click();
  const typeDialog = page.getByRole('dialog', { name: 'Nouveau type de diplôme' });
  await expect(typeDialog).toBeVisible();
  await typeDialog.getByLabel('Code').fill('LIC');
  await typeDialog.getByLabel('Libellé officiel (français)').fill('Licence professionnelle');
  await typeDialog.getByLabel('Libellé officiel (anglais)').fill('Professional Bachelor’s Degree');
  await typeDialog.getByRole('button', { name: 'Créer', exact: true }).click();
  await expect(page.getByText('Référentiel créé.')).toBeVisible();

  await page.getByRole('link', { name: /Parcours/ }).click();
  await page.getByRole('button', { name: 'Ajouter un parcours' }).click();
  const parcoursDialog = page.getByRole('dialog', { name: 'Nouveau parcours' });
  await expect(parcoursDialog).toBeVisible();
  await parcoursDialog.getByLabel('Spécialité').selectOption('1');
  await parcoursDialog.getByLabel('Type de diplôme').selectOption('1');
  await parcoursDialog.getByRole('button', { name: 'Créer', exact: true }).click();
  await expect(page.getByText('Référentiel créé.')).toBeVisible();

  await page.getByRole('button', { name: 'Modifier' }).first().click();
  const parcoursEditDialog = page.getByRole('dialog', { name: 'Modifier le parcours' });
  await expect(parcoursEditDialog).toBeVisible();
  await parcoursEditDialog.getByLabel('Type de diplôme').selectOption('2');
  await parcoursEditDialog.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Référentiel modifié.')).toBeVisible();

  await page.getByRole('link', { name: /Départements/ }).click();
  await page.getByRole('button', { name: 'Supprimer' }).first().click();
  const deleteDialog = page.getByRole('dialog', {
    name: 'Supprimer « Informatique et Télécommunications »',
  });
  await expect(deleteDialog).toBeVisible();
  await deleteDialog.getByLabel('Motif de suppression').fill('Référentiel de test');
  await deleteDialog.getByRole('button', { name: 'Supprimer le référentiel' }).click();
  await expect(page.getByText('Référentiel supprimé.')).toBeVisible();

  await expect.poll(() => referenceMutations.length).toBe(6);
  expect(referenceMutations).toEqual([
    {
      method: 'POST',
      path: '/api/departements',
      payload: {
        code: 'MATH',
        intitule: 'Mathématiques et Informatique',
        intituleEn: 'Mathematics and Computer Science',
      },
    },
    {
      method: 'PUT',
      path: '/api/specialites/1',
      payload: {
        code: 'GCI',
        intitule: 'Génie civil industriel',
        intituleEn: 'Industrial Civil Engineering',
        departementId: 1,
      },
    },
    {
      method: 'POST',
      path: '/api/types-diplomes',
      payload: {
        code: 'LIC',
        description: 'Licence professionnelle',
        descriptionEn: 'Professional Bachelor’s Degree',
      },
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

test('opens account mutations in accessible modal dialogs', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('diplome.admin.token', 'test-token');
    sessionStorage.setItem('diplome.admin.username', 'hamadou.bello');
  });
  await mockAdminApi(page);
  await page.goto('/admin/utilisateurs');

  await page.getByRole('button', { name: 'Créer un utilisateur' }).click();
  const createDialog = page.getByRole('dialog', { name: 'Créer un utilisateur' });
  await expect(createDialog).toHaveAttribute('aria-modal', 'true');
  await expect(createDialog.getByLabel('Nom d’utilisateur')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(createDialog).not.toBeVisible();

  await page.getByRole('button', { name: 'Modifier' }).first().click();
  const editDialog = page.getByRole('dialog', { name: 'Modifier hamadou.bello' });
  await expect(editDialog).toBeVisible();
  await expect(editDialog.getByLabel('Email')).toBeFocused();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Verrouiller', exact: true }).click();
  const lockDialog = page.getByRole('dialog', {
    name: 'Verrouiller le compte de hamadou.bello',
  });
  await expect(lockDialog).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Réinitialiser' }).first().click();
  const resetDialog = page.getByRole('dialog', {
    name: 'Réinitialiser le mot de passe de hamadou.bello',
  });
  await expect(resetDialog).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Supprimer' }).first().click();
  const deleteDialog = page.getByRole('dialog', {
    name: 'Supprimer le compte de hamadou.bello',
  });
  const reasonInput = deleteDialog.getByLabel('Motif de suppression');
  await expect(reasonInput).toBeVisible();
  await expect(reasonInput).toBeFocused();
  await reasonInput.fill('Compte de test');
  await page.keyboard.press('Escape');
  await expect(deleteDialog).not.toBeVisible();
});

test('edits an existing student from the administrative list', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('diplome.admin.token', 'test-token');
    sessionStorage.setItem('diplome.admin.username', 'hamadou.bello');
  });
  const studentMutations: Array<{
    method: string;
    path: string;
    payload: Record<string, unknown> | null;
  }> = [];
  await mockAdminApi(page, undefined, undefined, (mutation) => studentMutations.push(mutation));
  await page.goto('/admin/etudiants');

  await page.getByRole('button', { name: 'Modifier' }).click();
  const editDialog = page.getByRole('dialog', { name: 'Modifier Aïssatou Ngo Bakari' });
  await expect(editDialog).toHaveAttribute('aria-modal', 'true');
  await expect(editDialog.getByLabel('Nom complet')).toBeFocused();
  await expect(editDialog.getByLabel('Matricule')).toHaveValue('MAT-2024007');

  await editDialog.getByLabel('Matricule').fill('MAT-2024012');
  await editDialog.getByLabel('Date de naissance').fill('2002-04-15');
  await editDialog.getByLabel('Lieu de naissance').fill('Garoua');
  await editDialog.getByRole('button', { name: 'Enregistrer les modifications' }).click();

  await expect(page.getByText('Étudiant modifié.')).toBeVisible();
  expect(studentMutations).toEqual([
    {
      method: 'PUT',
      path: '/api/etudiants/1',
      payload: {
        matricule: 'MAT-2024012',
        nom: 'Aïssatou Ngo Bakari',
        dateDeNaissance: '2002-04-15',
        lieuDeNaissance: 'Garoua',
      },
    },
  ]);
});

test('opens diploma edits and lifecycle actions in modal dialogs', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('diplome.admin.token', 'test-token');
    sessionStorage.setItem('diplome.admin.username', 'hamadou.bello');
  });
  await mockAdminApi(page);
  await page.goto('/admin/diplomes');

  const draftRow = page.locator('tr').filter({ hasText: 'DIP-2026-001283' });
  await draftRow.getByRole('button', { name: 'Modifier' }).click();
  const editDialog = page.getByRole('dialog', { name: 'Modifier le diplôme' });
  await expect(editDialog).toHaveAttribute('aria-modal', 'true');
  await expect(editDialog.getByLabel('Numéro du diplôme')).toHaveValue('DIP-2026-001283');
  await page.keyboard.press('Escape');

  await draftRow.getByRole('button', { name: 'Supprimer' }).click();
  const deleteDialog = page.getByRole('dialog', {
    name: 'Supprimer le diplôme DIP-2026-001283',
  });
  await expect(deleteDialog.getByLabel('Motif de suppression')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.goto('/admin/diplomes/1');
  await page.getByRole('button', { name: 'Révoquer le diplôme' }).click();
  const revokeDialog = page.getByRole('dialog', { name: 'Révoquer ce diplôme' });
  await expect(revokeDialog.getByLabel('Motif de révocation')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Remplacer le diplôme' }).click();
  const replaceDialog = page.getByRole('dialog', { name: 'Remplacer ce diplôme' });
  await expect(replaceDialog.getByLabel('Document ID du diplôme de remplacement')).toBeVisible();
  await page.keyboard.press('Escape');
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
  const diplomaDialog = page.getByRole('dialog', { name: 'Nouveau diplôme' });
  await expect(diplomaDialog).toBeVisible();

  const mentionSelect = diplomaDialog.getByLabel('Mention');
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

  await diplomaDialog.getByLabel('Numéro du diplôme').fill('DIP-2026-001285');
  await diplomaDialog
    .getByLabel('Type de diplôme')
    .selectOption({ label: 'Ingénieur de conception' });
  await diplomaDialog.getByLabel('Parcours').selectOption({
    label: 'Informatique et Télécommunications / Génie informatique — Ingénieur de conception',
  });
  await diplomaDialog.getByLabel('Session').fill('Septembre 2026');
  await mentionSelect.selectOption(canonicalMentions[2]);
  await diplomaDialog.getByLabel('Matricule').fill('MAT-2024007');
  await diplomaDialog.getByLabel('Nom complet').fill('Aïssatou Ngo Bakari');
  await diplomaDialog.getByLabel('Date de naissance').fill('2002-04-14');
  await diplomaDialog.getByLabel('Lieu de naissance').fill('Maroua');
  await diplomaDialog.getByRole('button', { name: 'Créer le brouillon' }).click();

  await expect(page).toHaveURL(/\/admin\/diplomes\/1$/);
  expect(submittedPayload).toMatchObject({
    mention: 'Bien / Second Class Hons. Lower Division',
  });
});
