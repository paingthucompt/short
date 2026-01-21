import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { TableHead } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type SortDirection = 'asc' | 'desc' | null;
export type SortField = 'code' | 'click_count' | 'created_at' | null;

interface SortableHeaderProps {
  field: SortField;
  currentSort: SortField;
  currentDirection: SortDirection;
  onSort: (field: SortField) => void;
  children: React.ReactNode;
  className?: string;
}

export const SortableHeader = ({
  field,
  currentSort,
  currentDirection,
  onSort,
  children,
  className,
}: SortableHeaderProps) => {
  const isActive = currentSort === field;
  const sortLabel = isActive
    ? currentDirection === 'asc'
      ? 'sorted ascending'
      : 'sorted descending'
    : 'click to sort';

  return (
    <TableHead
      className={cn(
        "font-semibold cursor-pointer hover:bg-muted/50 transition-colors select-none",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        className
      )}
      onClick={() => onSort(field)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSort(field);
        }
      }}
      tabIndex={0}
      role="columnheader"
      aria-sort={isActive ? (currentDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
      aria-label={`${children}, ${sortLabel}`}
    >
      <div className="flex items-center gap-1">
        {children}
        <span className="ml-1" aria-hidden="true">
          {isActive ? (
            currentDirection === 'asc' ? (
              <ArrowUp className="h-4 w-4 text-primary" />
            ) : (
              <ArrowDown className="h-4 w-4 text-primary" />
            )
          ) : (
            <ArrowUpDown className="h-4 w-4 text-muted-foreground/50" />
          )}
        </span>
      </div>
    </TableHead>
  );
};
