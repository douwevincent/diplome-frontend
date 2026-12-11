import type { components } from './openapi';

type OpenApiMention = NonNullable<components['schemas']['DiplomeOptionsDto']['mentions']>[number];

export const MENTION_VALUES = [
  'Passable / Pass.',
  'Assez-Bien / Third Class',
  'Bien / Second Class Hons. Lower Division',
  'Très-Bien / Second Class Hons. Upper Division',
  'Excellent / First Class',
] as const satisfies readonly OpenApiMention[];

export type Mention = (typeof MENTION_VALUES)[number];

export type DocumentStatus = 'VALID' | 'REVOKED' | 'REPLACED';
export type UserRole = 'ADMIN' | 'USER' | 'ISSUER' | 'VERIFIER';
export type VerificationOutcome =
  | 'VALID'
  | 'INVALID_SIGNATURE'
  | 'UNKNOWN_KEY'
  | 'REVOKED'
  | 'REPLACED'
  | 'NOT_FOUND'
  | 'REGISTRY_MISMATCH'
  | 'STALE_REGISTRY'
  | 'UNSUPPORTED_VERSION';

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface Etudiant {
  id: number;
  matricule: string;
  nom: string;
  dateDeNaissance: string;
  lieuDeNaissance: string;
  deleted?: boolean;
  deletedAt?: string | null;
  deletedBy?: string | null;
  deletionReason?: string | null;
}

export interface UpdateStudentPayload {
  matricule: string;
  nom: string;
  dateDeNaissance: string;
  lieuDeNaissance: string;
}

export interface TypeDiplome {
  id: number;
  code: string;
  description: string;
  descriptionEn?: string | null;
}

export interface Departement {
  id: number;
  code: string;
  intitule: string;
  intituleEn?: string | null;
}

export interface Specialite {
  id: number;
  code: string;
  intitule: string;
  intituleEn?: string | null;
  departement: Departement;
}

export interface Parcours {
  id: number;
  specialite: Specialite;
  typeDiplome: TypeDiplome;
}

export interface DiplomeListItem {
  id: number;
  numero: string;
  documentId: string;
  typeCode: string;
  typeDescription: string;
  matricule: string;
  nom: string;
  session: string;
  mention: Mention;
  anneeDelivrance: string;
  status: DocumentStatus;
  revision: number;
  signed: boolean;
  done: boolean;
  signedAt?: string | null;
  deleted: boolean;
}

export interface DiplomeDetail {
  id: number;
  numero: string;
  typeDiplome: TypeDiplome;
  session: string;
  mention: Mention;
  anneeDelivrance: string;
  parcours: Parcours;
  etudiant: Etudiant;
  documentId: string;
  revision: number;
  status: DocumentStatus;
  done: boolean;
  signed: boolean;
  keyId?: string | null;
  signedAt?: string | null;
  statusChangedAt?: string | null;
  deletedAt?: string | null;
  deletedBy?: string | null;
  deletionReason?: string | null;
}

export interface DiplomeStats {
  total: number;
  valid: number;
  revoked: number;
  replaced: number;
  signed: number;
  unsigned: number;
  generated: number;
}

export interface DiplomeOptions {
  types: TypeDiplome[];
  departements: Departement[];
  specialites: Specialite[];
  parcours: Parcours[];
  mentions: Mention[];
}

export interface CreateDiplomaPayload {
  id: null;
  numeroDiplome: string;
  typeDiplome: TypeDiplome;
  session: string;
  mention: Mention;
  anneeDelivrance: string;
  parcours: Parcours;
  etudiant: {
    id: null;
    matricule: string;
    nom: string;
    dateDeNaissance: string;
    lieuDeNaissance: string;
  };
}

export type UpdateDiplomaPayload = Omit<CreateDiplomaPayload, 'id'> & {
  id: number;
};

export interface StatusEvent {
  oldStatus?: DocumentStatus | null;
  newStatus: DocumentStatus;
  reason?: string | null;
  changedBy: string;
  changedAt: string;
  replacementDocumentId?: string | null;
}

export interface SignatureInfo {
  id: number;
  documentId: string;
  revision: number;
  keyId: string;
  signedAt: string;
  signedQr: string;
}

export interface ImportResult {
  imported: number;
  skipped: number;
  errors: Array<{ row: number; message: string }>;
}

export type ImportFormat = 'CSV' | 'XLSX';

export interface ImportField {
  key: string;
  label: string;
  required: boolean;
}

export interface ImportSourceColumn {
  index: number;
  name: string;
  sampleValues: string[];
}

export interface ImportPreview {
  format: ImportFormat;
  sheet: string | null;
  fields: ImportField[];
  sourceColumns: ImportSourceColumn[];
  suggestedMapping: Record<string, number>;
  unmappedRequired: string[];
}

export type ImportColumnMapping = Record<string, number>;

export interface User {
  id: number;
  username: string;
  email: string;
  locked: boolean;
  activated: boolean;
  role: UserRole;
  deleted: boolean;
  deletedAt?: string | null;
  deletedBy?: string | null;
  deletionReason?: string | null;
}

export interface ReferenceResource {
  id: number;
  code?: string | null;
  label: string;
  labelEn?: string | null;
  departementId?: number | null;
  specialiteId?: number | null;
  typeDiplomeId?: number | null;
  deleted: boolean;
  deletedAt?: string | null;
  deletedBy?: string | null;
  deletionReason?: string | null;
}

export type EditableReferenceKind = 'departements' | 'specialites' | 'types-diplomes' | 'parcours';
export type ReferenceKind = EditableReferenceKind;

export type DepartementRequest = components['schemas']['DepartementRequest'];
export type SpecialiteRequest = components['schemas']['SpecialiteRequest'];
export type TypeDiplomeRequest = components['schemas']['TypeDiplomeRequest'];
export type ParcoursRequest = components['schemas']['ParcoursRequest'];

export interface ReferencePayloadByKind {
  departements: DepartementRequest;
  specialites: SpecialiteRequest;
  'types-diplomes': TypeDiplomeRequest;
  parcours: ParcoursRequest;
}

export interface CreateUserPayload {
  username: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface VerificationReport {
  result: VerificationOutcome;
  message: string;
  keyId?: string | null;
  claims?: Record<string, unknown> | null;
  registryStatus?: DocumentStatus | null;
  registryVersion?: number | null;
  verifiedAt: string;
}

export interface DiplomaListParams {
  q?: string;
  status?: DocumentStatus;
  signed?: boolean;
  generated?: boolean;
  includeDeleted?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export interface QrArchiveParams {
  all?: boolean;
  year?: number;
}

export interface UserListParams {
  q?: string;
  role?: UserRole;
  locked?: boolean;
  activated?: boolean;
  includeDeleted?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export type TokenProvider = () => string | null | undefined;
export type RefreshTokenProvider = () => string | null | undefined;
export type UnauthorizedHandler = () => void;

export interface AuthTokens {
  jwt: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

export type TokensUpdatedHandler = (tokens: AuthTokens) => void;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly payload: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class DiplomeApiClient {
  constructor(
    private readonly baseUrl = '/api',
    private readonly tokenProvider: TokenProvider = () => null,
    private readonly unauthorizedHandler: UnauthorizedHandler = () => undefined,
    private readonly refreshTokenProvider: RefreshTokenProvider = () => null,
    private readonly tokensUpdatedHandler: TokensUpdatedHandler = () => undefined,
  ) {}

  login(username: string, password: string): Promise<AuthTokens> {
    return this.request<AuthTokens>('/auth/authenticate', {
      method: 'POST',
      body: { username, password },
    });
  }

  changePassword(currentPassword: string, newPassword: string): Promise<void> {
    return this.request<void>('/auth/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
    });
  }

  async logout(refreshToken: string): Promise<void> {
    const response = await fetch(this.url('/auth/logout'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!response.ok) {
      throw new ApiError(`Déconnexion impossible (${response.status})`, response.status, null);
    }
  }

  refreshSession(): Promise<AuthTokens | null> {
    if (!this.refreshPromise) {
      this.refreshPromise = this.performRefresh().finally(() => {
        this.refreshPromise = null;
      });
    }
    return this.refreshPromise;
  }

  discardSession(): void {
    this.refreshGeneration += 1;
  }

  listDiplomas(params: DiplomaListParams = {}): Promise<PageResponse<DiplomeListItem>> {
    return this.request('/diplomes', { query: toQuery(params) });
  }

  createDiploma(payload: CreateDiplomaPayload): Promise<DiplomeDetail> {
    return this.request('/diplomes', { method: 'POST', body: payload });
  }

  updateDiploma(id: number, payload: UpdateDiplomaPayload): Promise<DiplomeDetail> {
    return this.request(`/diplomes/${id}`, { method: 'PUT', body: payload });
  }

  getDiploma(id: number): Promise<DiplomeDetail> {
    return this.request(`/diplomes/${id}`);
  }

  getDiplomaByDocumentId(documentId: string): Promise<DiplomeDetail> {
    return this.request(`/diplomes/document/${encodeURIComponent(documentId)}`);
  }

  getDiplomaHistory(id: number): Promise<StatusEvent[]> {
    return this.request(`/diplomes/${id}/history`);
  }

  getSignature(id: number): Promise<SignatureInfo> {
    return this.request(`/diplomes/${id}/signature`);
  }

  getStats(): Promise<DiplomeStats> {
    return this.request('/diplomes/stats');
  }

  getOptions(): Promise<DiplomeOptions> {
    return this.request('/diplomes/options');
  }

  signDiploma(id: number): Promise<unknown> {
    return this.request(`/admin/documents/${id}/sign`, { method: 'POST' });
  }

  signPending(): Promise<{ signed: number }> {
    return this.request('/admin/documents/sign-pending', { method: 'POST' });
  }

  revoke(documentId: string, reason: string): Promise<unknown> {
    return this.request(`/admin/documents/${documentId}/revoke`, {
      method: 'POST',
      body: { reason },
    });
  }

  replace(documentId: string, replacementDocumentId: string, reason: string): Promise<unknown> {
    return this.request(`/admin/documents/${documentId}/replace`, {
      method: 'POST',
      body: { replacementDocumentId, reason },
    });
  }

  previewImport(file: File): Promise<ImportPreview> {
    const body = new FormData();
    body.append('file', file);
    return this.request('/diplomes/import/preview', { method: 'POST', formData: body });
  }

  importDiplomas(file: File, mapping: ImportColumnMapping = {}): Promise<ImportResult> {
    const body = new FormData();
    body.append('file', file);
    if (Object.keys(mapping).length) {
      body.append(
        'mapping',
        new Blob([JSON.stringify({ columns: mapping })], { type: 'application/json' }),
      );
    }
    return this.request('/diplomes/import', { method: 'POST', formData: body });
  }

  importCsv(file: File, mapping: ImportColumnMapping = {}): Promise<ImportResult> {
    return this.importDiplomas(file, mapping);
  }

  downloadQr(id: number): Promise<DownloadFile> {
    return this.download(`/diplomes/${id}/qr`);
  }

  downloadQrArchive(params: QrArchiveParams = {}): Promise<DownloadFile> {
    return this.download('/generate/qr', {
      method: 'POST',
      query: {
        all: params.all,
        year: params.year,
      },
    });
  }

  downloadRegistrySnapshot(): Promise<DownloadFile> {
    return this.download('/admin/registry/snapshot', { method: 'POST' });
  }

  downloadTrustBundle(): Promise<DownloadFile> {
    return this.download('/admin/trust-bundle');
  }

  deleteDiploma(id: number, reason?: string): Promise<void> {
    return this.request(`/diplomes/${id}`, {
      method: 'DELETE',
      query: reason ? { reason } : {},
    });
  }

  listUsers(params: UserListParams = {}): Promise<PageResponse<User>> {
    return this.request('/admin/utilisateurs', { query: toQuery(params) });
  }

  createUser(payload: CreateUserPayload): Promise<User> {
    return this.request('/admin/utilisateurs', { method: 'POST', body: payload });
  }

  updateUserEmail(id: number, email: string): Promise<User> {
    return this.request(`/admin/utilisateurs/${id}`, {
      method: 'PUT',
      body: { email },
    });
  }

  changeUserRole(id: number, role: UserRole): Promise<User> {
    return this.request(`/admin/utilisateurs/${id}/role`, {
      method: 'PATCH',
      body: { role },
    });
  }

  lockUser(id: number): Promise<User> {
    return this.request(`/admin/utilisateurs/${id}/lock`, { method: 'PATCH' });
  }

  unlockUser(id: number): Promise<User> {
    return this.request(`/admin/utilisateurs/${id}/unlock`, { method: 'PATCH' });
  }

  resetUserPassword(id: number): Promise<{ temporaryPassword: string }> {
    return this.request(`/admin/utilisateurs/${id}/reset-password`, { method: 'POST' });
  }

  deleteUser(id: number, reason?: string): Promise<void> {
    return this.request(`/admin/utilisateurs/${id}`, {
      method: 'DELETE',
      query: reason ? { reason } : {},
    });
  }

  listStudents(q = '', includeDeleted = false): Promise<PageResponse<Etudiant>> {
    return this.request('/etudiants', { query: { q, includeDeleted, size: 100 } });
  }

  updateStudent(id: number, payload: UpdateStudentPayload): Promise<Etudiant> {
    return this.request(`/etudiants/${id}`, { method: 'PUT', body: payload });
  }

  deleteStudent(id: number, reason?: string): Promise<void> {
    return this.request(`/etudiants/${id}`, {
      method: 'DELETE',
      query: reason ? { reason } : {},
    });
  }

  listReference(kind: ReferenceKind, includeDeleted = false) {
    return this.request<ReferenceResource[]>(`/${kind}`, { query: { includeDeleted } });
  }

  createReference<K extends EditableReferenceKind>(
    kind: K,
    payload: ReferencePayloadByKind[K],
  ): Promise<ReferenceResource> {
    return this.request(`/${kind}`, { method: 'POST', body: payload });
  }

  updateReference<K extends EditableReferenceKind>(
    kind: K,
    id: number,
    payload: ReferencePayloadByKind[K],
  ): Promise<ReferenceResource> {
    return this.request(`/${kind}/${id}`, { method: 'PUT', body: payload });
  }

  restoreReference(kind: ReferenceKind, id: number): Promise<ReferenceResource> {
    return this.request(`/${kind}/${id}/restore`, { method: 'POST' });
  }

  deleteReference(kind: ReferenceKind, id: number, reason?: string): Promise<void> {
    return this.request(`/${kind}/${id}`, {
      method: 'DELETE',
      query: reason ? { reason } : {},
    });
  }

  private async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const response = await this.fetchWithRefresh(path, options);

    if (!response.ok) {
      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        payload = await response.text();
      }
      const message =
        typeof payload === 'object' && payload && 'error' in payload
          ? String(payload.error)
          : `Erreur HTTP ${response.status}`;
      throw new ApiError(message, response.status, payload);
    }

    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  private async download(path: string, options: RequestOptions = {}): Promise<DownloadFile> {
    const response = await this.fetchWithRefresh(path, options);
    if (!response.ok) {
      throw new ApiError(`Téléchargement impossible (${response.status})`, response.status, null);
    }
    const disposition = response.headers.get('Content-Disposition') ?? '';
    const match = /filename="?([^";]+)"?/i.exec(disposition);
    return {
      blob: await response.blob(),
      filename: match?.[1] ?? 'telechargement',
    };
  }

  private async fetchWithRefresh(path: string, options: RequestOptions): Promise<Response> {
    const token = this.tokenProvider() ?? null;
    let response = await this.fetchOnce(path, options, token);
    if (response.status !== 401 || path === '/auth/authenticate') return response;

    const currentToken = this.tokenProvider() ?? null;
    const refreshed =
      currentToken && currentToken !== token ? { jwt: currentToken } : await this.refreshSession();
    const retryToken = refreshed?.jwt ?? this.tokenProvider() ?? null;

    if (retryToken && retryToken !== token) {
      response = await this.fetchOnce(path, options, retryToken);
      if (response.status !== 401) return response;
    }

    if (token || this.refreshTokenProvider()) this.unauthorizedHandler();
    return response;
  }

  private fetchOnce(
    path: string,
    options: RequestOptions,
    token: string | null,
  ): Promise<Response> {
    const headers = new Headers(options.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);

    let body: BodyInit | undefined;
    if (options.formData) {
      body = options.formData;
    } else if (options.body !== undefined) {
      headers.set('Content-Type', 'application/json');
      body = JSON.stringify(options.body);
    }

    return fetch(this.url(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body,
    });
  }

  private async performRefresh(): Promise<AuthTokens | null> {
    const refreshToken = this.refreshTokenProvider();
    if (!refreshToken) return null;
    const refreshGeneration = this.refreshGeneration;

    try {
      const response = await fetch(this.url('/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!response.ok) return null;

      const payload = (await response.json()) as Partial<AuthTokens>;
      if (
        typeof payload.jwt !== 'string' ||
        !payload.jwt ||
        typeof payload.refreshToken !== 'string' ||
        !payload.refreshToken
      ) {
        return null;
      }

      const tokens = payload as AuthTokens;
      if (refreshGeneration !== this.refreshGeneration) return null;
      this.tokensUpdatedHandler(tokens);
      return tokens;
    } catch {
      return null;
    }
  }

  private url(path: string, query?: QueryValues): string {
    const base = this.baseUrl.endsWith('/') ? this.baseUrl : `${this.baseUrl}/`;
    const url = new URL(path.replace(/^\//, ''), `${window.location.origin}${base}`);
    Object.entries(query ?? {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
    return url.toString();
  }

  private refreshPromise: Promise<AuthTokens | null> | null = null;
  private refreshGeneration = 0;
}

export interface DownloadFile {
  blob: Blob;
  filename: string;
}

type QueryValues = Record<string, string | number | boolean | undefined>;

function toQuery(value: object): QueryValues {
  return value as QueryValues;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  formData?: FormData;
  query?: QueryValues;
  headers?: HeadersInit;
}

export function saveDownload(file: DownloadFile): void {
  const href = URL.createObjectURL(file.blob);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = file.filename;
  anchor.click();
  URL.revokeObjectURL(href);
}
