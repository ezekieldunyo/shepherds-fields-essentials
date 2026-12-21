/** Always on the page, so screen readers announce a message when it appears. */
export function ErrorMessage({ children }: { children: string | null }) {
  return (
    <div role="alert" className="empty:hidden">
      {children && (
        <p className="rounded-lg bg-red-100 px-4 py-3 font-medium text-red-900">
          {children}
        </p>
      )}
    </div>
  );
}

export function SavedMessage({ children }: { children: string | null }) {
  return (
    <div role="status" className="empty:hidden">
      {children && (
        <p className="rounded-lg bg-green-100 px-4 py-3 font-medium text-green-900">
          {children}
        </p>
      )}
    </div>
  );
}
