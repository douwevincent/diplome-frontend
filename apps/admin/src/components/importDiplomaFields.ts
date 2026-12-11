import type { ImportField } from '@diplome/api-client';

const studentFieldKeys = ['matricule', 'nom', 'date_naissance', 'lieu_naissance'] as const;

const studentFieldKeySet = new Set<string>(studentFieldKeys);

export function placeStudentFieldsFirst(fields: readonly ImportField[]): ImportField[] {
  const fieldsByKey = new Map(fields.map((field) => [field.key, field]));
  const studentFields = studentFieldKeys.flatMap((key) => {
    const field = fieldsByKey.get(key);
    return field ? [field] : [];
  });

  return [...studentFields, ...fields.filter((field) => !studentFieldKeySet.has(field.key))];
}
