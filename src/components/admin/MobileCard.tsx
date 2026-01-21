import { Copy, ExternalLink, Pencil, Trash2, Globe, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ShortLink {
  id: string;
  code: string;
  original_url: string;
  click_count: number;
  created_at: string;
  owner_id: string | null;
}

interface MobileCardProps {
  link: ShortLink;
  isSelected: boolean;
  onSelect: (id: string, checked: boolean) => void;
  onCopy: (code: string) => void;
  onEdit: (link: ShortLink) => void;
  onDelete: (id: string, code: string) => void;
  formatDate: (date: string) => string;
}

export const MobileCard = ({
  link,
  isSelected,
  onSelect,
  onCopy,
  onEdit,
  onDelete,
  formatDate,
}: MobileCardProps) => {
  const isPublic = link.owner_id === null;

  return (
    <article 
      className={`border rounded-xl p-4 bg-card transition-shadow ${isSelected ? 'ring-2 ring-primary shadow-md' : ''}`}
      aria-label={`Short link ${link.code}`}
    >
      <div className="flex items-start gap-3">
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelect(link.id, checked as boolean)}
          className="mt-1"
          aria-label={`Select ${link.code}`}
        />
        <div className="flex-1 min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <code className="font-mono text-sm font-medium bg-muted px-2 py-1 rounded truncate">
                /{link.code}
              </code>
              <Badge 
                variant={isPublic ? "secondary" : "outline"}
                className={`shrink-0 text-xs ${isPublic ? "" : "border-primary/50 text-primary"}`}
              >
                {isPublic ? (
                  <>
                    <Globe className="h-3 w-3 mr-1" />
                    Public
                  </>
                ) : (
                  <>
                    <Shield className="h-3 w-3 mr-1" />
                    Admin
                  </>
                )}
              </Badge>
            </div>
            <Badge 
              variant={link.click_count > 0 ? "default" : "secondary"}
              className={link.click_count > 10 ? "gradient-primary text-white border-0" : ""}
            >
              {link.click_count} clicks
            </Badge>
          </div>
          
          <p className="text-sm text-muted-foreground truncate" title={link.original_url}>
            {link.original_url}
          </p>
          
          <p className="text-xs text-muted-foreground">
            {formatDate(link.created_at)}
          </p>
          
          <div className="flex items-center gap-2 pt-2 border-t" role="group" aria-label={`Actions for ${link.code}`}>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 min-h-[44px]"
              onClick={() => window.open(`/${link.code}`, '_blank')}
              aria-label={`Test redirect for ${link.code}`}
            >
              <ExternalLink className="h-4 w-4 mr-1.5 shrink-0" />
              Test
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1 min-h-[44px]"
              onClick={() => onCopy(link.code)}
              aria-label={`Copy URL for ${link.code}`}
            >
              <Copy className="h-4 w-4 mr-1.5 shrink-0" />
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="min-h-[44px] min-w-[44px]"
              onClick={() => onEdit(link)}
              aria-label={`Edit ${link.code}`}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10 min-h-[44px] min-w-[44px]"
                  aria-label={`Delete ${link.code}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Link?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete <code className="font-mono font-bold bg-muted px-1 rounded">/{link.code}</code>.
                    This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDelete(link.id, link.code)}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    </article>
  );
};
