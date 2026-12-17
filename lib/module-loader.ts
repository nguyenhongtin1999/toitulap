// Tải một phần mã khi cần, tách khỏi gói chính của app.
// Tải đúng một lần; nếu tải lỗi (mất mạng) thì lần gọi sau sẽ thử lại.
export type ModuleLoader<T> = { load: () => Promise<T>; peek: () => T | null };

export function moduleLoader<T>(importer: () => Promise<T>): ModuleLoader<T> {
  let loaded: T | null = null;
  let pending: Promise<T> | null = null;
  return {
    peek: () => loaded,
    load: () => {
      if (loaded) return Promise.resolve(loaded);
      pending ??= importer().then(value => { loaded = value; return value; }, (error: unknown) => { pending = null; throw error; });
      return pending;
    },
  };
}
