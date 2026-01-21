import { Skeleton } from "@/components/ui/skeleton";
import { TableBody, TableCell, TableRow } from "@/components/ui/table";

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
}

export const TableSkeleton = ({ rows = 5, columns = 7 }: TableSkeletonProps) => {
  return (
    <TableBody>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <TableRow key={rowIndex} className={rowIndex % 2 === 0 ? 'bg-background' : 'bg-muted/20'}>
          {Array.from({ length: columns }).map((_, colIndex) => (
            <TableCell key={colIndex}>
              <Skeleton 
                className={`h-4 ${
                  colIndex === 0 ? 'w-5' : 
                  colIndex === 1 ? 'w-20' : 
                  colIndex === 2 ? 'w-32' : 
                  colIndex === 3 ? 'w-48' : 
                  colIndex === 4 ? 'w-12' : 
                  colIndex === 5 ? 'w-28' : 
                  'w-24'
                }`} 
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </TableBody>
  );
};
