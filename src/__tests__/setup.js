import '@testing-library/jest-dom';
import { vi } from 'vitest';

// ====== Polyfill: ResizeObserver (отсутствует в jsdom) ======
class ResizeObserverPolyfill {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = ResizeObserverPolyfill;
}

// ====== Polyfill: matchMedia (отсутствует в jsdom) ======
if (typeof globalThis.matchMedia === 'undefined') {
  globalThis.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  });
}

// ====== In-memory store для мока Supabase ======
const store = new Map();
let ideaIdCounter = 1;
let catIdCounter = 1;

function genId(prefix) {
  if (prefix === 'idea') return `idea-${ideaIdCounter++}`;
  if (prefix === 'cat') return `cat-${catIdCounter++}`;
  if (prefix === 'ic') return `ic-${catIdCounter++}`;
  return `row-${Date.now()}-${Math.random()}`;
}

// ====== Mock: @/lib/supabase.js ======

/**
 * Builder-объект для цепочковых вызовов Supabase:
 *   from(table).select().eq().order().order()...
 * checked() делает const { data, error } = await request.
 * Поэтому каждый шаг цепочки возвращает Promise-like объект с { data, error }.
 */
function createBuilder(table) {
  if (!store.has(table)) store.set(table, []);
  const data = store.get(table);

  function makePromise(filteredData) {
    return {
      // Для checked(): await request → { data, error }
      then: function (onFulfilled, onRejected) {
        return Promise.resolve({ data: filteredData, error: null })
          .then(onFulfilled)
          .catch(onRejected);
      },
      // Для .single(): await request.single()
      single: () =>
        Promise.resolve({
          data: filteredData.length ? filteredData[0] : null,
          error: null,
        }),
      // Поддержка .in()
      in: function (field, values) {
        const innerFiltered = filteredData.filter(r => values.includes(r[field]));
        return makePromise(innerFiltered);
      },
      // Поддержка .order() (для цепочки .order().order())
      order: function (field2, opts) {
        const sorted = [...filteredData].sort((a, b) => {
          const aVal = a[field2];
          const bVal = b[field2];
          if (typeof aVal === 'number' && typeof bVal === 'number') {
            return opts?.ascending ? aVal - bVal : bVal - aVal;
          }
          return opts?.ascending
            ? String(aVal).localeCompare(String(bVal))
            : String(bVal).localeCompare(String(aVal));
        });
        return makePromise(sorted);
      },
    };
  }

  return {
    select: function (cols) {
      return {
        eq: function (field, value) {
          const filtered = data.filter(r => r[field] === value);
          return makePromise(filtered);
        },
        then: function (onFulfilled, onRejected) {
          return makePromise(data).then(onFulfilled).catch(onRejected);
        },
      };
    },
    insert: function (payload) {
      const arr = Array.isArray(payload) ? payload : [payload];
      const now = new Date().toISOString();
      const inserted = arr.map((item) => {
        let row;
        if (table === 'ideas') {
          row = {
            id: genId('idea'),
            ...item,
            created_at: item.created_at || now,
            updated_at: now,
          };
        } else if (table === 'idea_categories') {
          row = { ...item, id: genId('ic') };
        } else if (table === 'categories') {
          row = {
            id: genId('cat'),
            ...item,
            is_default: item.is_default ?? false,
            created_at: now,
          };
        } else {
          row = { ...item, id: genId('row'), created_at: now, updated_at: now };
        }
        data.push(row);
        return row;
      });
      return {
        select: () => ({
          single: () =>
            Promise.resolve({ data: inserted[inserted.length - 1], error: null }),
          then: function (onFulfilled, onRejected) {
            return Promise.resolve({ data: inserted, error: null })
              .then(onFulfilled)
              .catch(onRejected);
          },
        }),
      };
    },
    update: function (fields) {
      return {
        eq: function (field, value) {
          return {
            select: () => {
              const idx = data.findIndex(r => r[field] === value);
              if (idx === -1)
                return {
                  single: () =>
                    Promise.resolve({ data: null, error: new Error('not found') }),
                  then(onFulfilled, onRejected) {
                    return Promise.reject(new Error('not found'))
                      .then(onFulfilled)
                      .catch(onRejected);
                  },
                };
              Object.assign(data[idx], fields, { updated_at: new Date().toISOString() });
              return {
                single: () => Promise.resolve({ data: data[idx], error: null }),
                then: function (onFulfilled, onRejected) {
                  return Promise.resolve({ data: [data[idx]], error: null })
                    .then(onFulfilled)
                    .catch(onRejected);
                },
              };
            },
          };
        },
      };
    },
    delete: function () {
      return {
        eq: function (field, value) {
          return {
            select: () => {
              const idx = data.findIndex(r => r[field] === value);
              const deleted = idx !== -1 ? data.splice(idx, 1)[0] : null;
              return {
                single: () => Promise.resolve({ data: deleted, error: null }),
                then: function (onFulfilled, onRejected) {
                  return Promise.resolve({ data: deleted ? [deleted] : [], error: null })
                    .then(onFulfilled)
                    .catch(onRejected);
                },
              };
            },
          };
        },
      };
    },
  };
}

const mockSupabase = {
  auth: {
    getSession: vi.fn(async () => {
      const storedUser = store.get('auth_user');
      if (storedUser) {
        return { data: { session: { user: storedUser } }, error: null };
      }
      return { data: { session: null }, error: null };
    }),
    signUp: vi.fn(async () => ({ data: { session: null }, error: null })),
    signInWithPassword: vi.fn(async () => ({ data: { session: null }, error: null })),
    signOut: vi.fn(async () => ({ error: null })),
    onAuthStateChange: vi.fn(() => ({
      data: { subscription: { unsubscribe: vi.fn() } },
    })),
    getUser: vi.fn(),
  },
  from: function (table) {
    return createBuilder(table);
  },
  rpc: vi.fn(async (name) => {
    if (name === 'seed_user_data') return { data: null, error: null };
    return { data: null, error: new Error(`Unknown RPC: ${name}`) };
  }),
};

vi.mock('@/lib/supabase.js', () => ({
  supabase: mockSupabase,
}));

// ====== Mock: @/auth-context ======
const testUser = {
  id: 'test-user-1',
  email: 'test@example.com',
  aud: 'authenticated',
  role: 'authenticated',
  created_at: new Date().toISOString(),
};

vi.mock('@/auth-context', () => ({
  AuthProvider: ({ children }) => children,
  useAuth: () => ({
    currentUser: { user: testUser, email: 'test@example.com' },
    loading: false,
    login: vi.fn().mockResolvedValue({ ok: true }),
    register: vi.fn(),
    logout: vi.fn().mockResolvedValue(undefined),
  }),
}));

// ====== Helpers ======

/**
 * Очистить in-memory store и сбросить счётчики.
 */
export function resetStore() {
  store.clear();
  ideaIdCounter = 1;
  catIdCounter = 1;
  vi.clearAllMocks();
}
