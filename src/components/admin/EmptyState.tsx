import { Link2, Plus, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  hasSearchQuery: boolean;
  onClearSearch?: () => void;
}

export const EmptyState = ({ hasSearchQuery, onClearSearch }: EmptyStateProps) => {
  if (hasSearchQuery) {
    return (
      <div className="p-12 text-center">
        <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
          <SearchX className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="font-semibold text-foreground mb-2">No matches found</h3>
        <p className="text-muted-foreground text-sm mb-4">
          Try adjusting your search terms or clear the filter.
        </p>
        {onClearSearch && (
          <Button variant="outline" size="sm" onClick={onClearSearch}>
            Clear Search
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="p-12 text-center">
      <div className="w-20 h-20 rounded-full gradient-subtle flex items-center justify-center mx-auto mb-6">
        <Link2 className="h-10 w-10 text-primary" />
      </div>
      <h3 className="text-xl font-semibold text-foreground mb-2">Create your first link</h3>
      <p className="text-muted-foreground text-sm max-w-sm mx-auto mb-6">
        Get started by creating a short link using the form above. 
        Track clicks and manage all your URLs in one place.
      </p>
      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Plus className="h-4 w-4" />
        <span>Use the "Create New Short Link" form above</span>
      </div>
    </div>
  );
};
