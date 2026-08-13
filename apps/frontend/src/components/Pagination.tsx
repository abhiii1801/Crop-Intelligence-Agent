interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ currentPage, totalPages, totalItems, pageSize, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
      <div className="text-subtle" style={{ fontSize: '0.85rem' }}>
        Showing <strong>{startItem}–{endItem}</strong> of <strong>{totalItems}</strong> fields
      </div>
      <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
        <button
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem', opacity: currentPage === 1 ? 0.5 : 1, cursor: currentPage === 1 ? 'not-allowed' : 'pointer' }}
        >
          ← Prev
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            style={{
              padding: '0.4rem 0.75rem',
              fontSize: '0.85rem',
              fontWeight: p === currentPage ? 600 : 400,
              background: p === currentPage ? 'var(--moss)' : 'rgba(0,0,0,0.03)',
              color: p === currentPage ? '#fff' : 'var(--ink)',
              border: '1px solid var(--mist)',
              cursor: 'pointer'
            }}
          >
            {p}
          </button>
        ))}
        <button
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem', opacity: currentPage === totalPages ? 0.5 : 1, cursor: currentPage === totalPages ? 'not-allowed' : 'pointer' }}
        >
          Next →
        </button>
      </div>
    </div>
  );
}
