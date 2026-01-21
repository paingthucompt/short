import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api, ShortLink } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { 
  Copy, Trash2, Plus, Link2, Pencil, Search, LogOut, AlertCircle,
  ExternalLink, BarChart3, Home, ChartArea, User, Mail, Shield,
} from "lucide-react";
import { generateUniqueCode, isValidUrl, isValidCode } from "@/lib/generateCode";
import { TableSkeleton } from "@/components/admin/TableSkeleton";
import { EmptyState } from "@/components/admin/EmptyState";
import { BulkDeleteDialog } from "@/components/admin/BulkDeleteDialog";
import { PaginationControls } from "@/components/admin/PaginationControls";
import { SortableHeader, SortField, SortDirection } from "@/components/admin/SortableHeader";
import { BrandLogo } from "@/components/BrandLogo";
import { AnalyticsSection } from "@/components/analytics/AnalyticsSection";
import Footer from "@/components/Footer";

const Dashboard = () => {
  const [links, setLinks] = useState<ShortLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [originalUrl, setOriginalUrl] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [editingLink, setEditingLink] = useState<ShortLink | null>(null);
  const [editUrl, setEditUrl] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("links");
  
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user, isAdmin, isClient, loading: authLoading, roleLoading, signOut } = useAuth();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);

  useKeyboardShortcuts({
    onSearch: () => searchInputRef.current?.focus(),
    onNewLink: () => urlInputRef.current?.focus(),
    enabled: !editingLink && !bulkDeleteOpen,
  });

  const previewCode = customCode.trim() || "[auto-generated]";
  const previewUrl = `${window.location.origin}/${previewCode}`;
  const editPreviewUrl = editCode.trim() ? `${window.location.origin}/${editCode.trim()}` : "";

  useEffect(() => {
    if (!authLoading && !roleLoading) {
      if (!user) {
        navigate("/login");
      } else if (isAdmin) {
        navigate("/admin");
      } else if (!isClient) {
        toast({ title: "Access Denied", description: "You need a client account to access the dashboard.", variant: "destructive" });
        navigate("/");
      }
    }
  }, [user, isAdmin, isClient, authLoading, roleLoading, navigate, toast]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  const fetchLinks = async () => {
    if (!user) return;
    const { data, error } = await api.getLinks();
    if (error) {
      toast({ title: "Error", description: "Failed to load links", variant: "destructive" });
      return;
    }
    setLinks(data || []);
    setLoading(false);
  };

  useEffect(() => {
    if (user && isClient) fetchLinks();
  }, [user, isClient]);

  const handleSort = useCallback((field: SortField) => {
    if (sortField === field) {
      if (sortDirection === 'asc') setSortDirection('desc');
      else if (sortDirection === 'desc') { setSortField(null); setSortDirection(null); }
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  }, [sortField, sortDirection]);

  const filteredAndSortedLinks = useMemo(() => {
    let result = [...links];
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(link => link.code.toLowerCase().includes(query) || link.original_url.toLowerCase().includes(query));
    }
    if (sortField && sortDirection) {
      result.sort((a, b) => {
        let comparison = 0;
        if (sortField === 'code') comparison = a.code.localeCompare(b.code);
        else if (sortField === 'click_count') comparison = a.click_count - b.click_count;
        else if (sortField === 'created_at') comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        return sortDirection === 'asc' ? comparison : -comparison;
      });
    }
    return result;
  }, [links, searchQuery, sortField, sortDirection]);

  const paginatedLinks = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredAndSortedLinks.slice(start, start + pageSize);
  }, [filteredAndSortedLinks, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredAndSortedLinks.length / pageSize);

  useEffect(() => { setCurrentPage(1); }, [searchQuery, pageSize]);

  const handleSelectAll = useCallback((checked: boolean) => {
    setSelectedIds(checked ? new Set(paginatedLinks.map(l => l.id)) : new Set());
  }, [paginatedLinks]);

  const handleSelectOne = useCallback((id: string, checked: boolean) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      checked ? next.add(id) : next.delete(id);
      return next;
    });
  }, []);

  const isAllSelected = paginatedLinks.length > 0 && paginatedLinks.every(l => selectedIds.has(l.id));

  const handleBulkDelete = async () => {
    setBulkDeleting(true);
    const idsToDelete = Array.from(selectedIds);
    const { error } = await api.bulkDeleteLinks(idsToDelete);
    if (error) {
      toast({ title: "Error", description: "Failed to delete selected links", variant: "destructive" });
      setBulkDeleting(false);
      return;
    }
    toast({ title: "✓ Links Deleted", description: `${idsToDelete.length} link${idsToDelete.length !== 1 ? 's' : ''} deleted.` });
    setSelectedIds(new Set());
    setBulkDeleteOpen(false);
    setBulkDeleting(false);
    fetchLinks();
  };

  const handleBulkCopy = () => {
    const selectedLinks = links.filter(l => selectedIds.has(l.id));
    const urls = selectedLinks.map(l => `${window.location.origin}/${l.code}`).join('\n');
    navigator.clipboard.writeText(urls);
    toast({ title: "✓ Copied to Clipboard", description: `${selectedLinks.length} URL${selectedLinks.length !== 1 ? 's' : ''} copied.` });
  };

  const existingCodes = useMemo(() => links.map(l => l.code), [links]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!originalUrl.trim()) { setError("Please enter a URL to shorten."); return; }
    if (!isValidUrl(originalUrl)) { setError("Please enter a valid URL starting with http:// or https://"); return; }
    let code = customCode.trim();
    if (code) {
      if (!isValidCode(code)) { setError("Code can only use letters, numbers, underscores, and hyphens."); return; }
      if (existingCodes.includes(code)) { setError(`"${code}" is already taken.`); return; }
    } else {
      code = generateUniqueCode(6, existingCodes);
    }
    setCreating(true);
    const { error: createError } = await api.createLink(originalUrl.trim(), code);
    if (createError) { setError(createError.message || "Something went wrong."); setCreating(false); return; }
    toast({ title: "✓ Link Created", description: `Your short link /${code} is now active.` });
    setOriginalUrl("");
    setCustomCode("");
    setCreating(false);
    fetchLinks();
  };

  const handleDelete = async (id: string, code: string) => {
    const { error } = await api.deleteLink(id);
    if (error) { toast({ title: "Error", description: "Failed to delete link", variant: "destructive" }); return; }
    toast({ title: "✓ Link Deleted", description: `Short link /${code} has been removed.` });
    setSelectedIds(prev => { const next = new Set(prev); next.delete(id); return next; });
    fetchLinks();
  };

  const openEditDialog = (link: ShortLink) => {
    setEditingLink(link);
    setEditUrl(link.original_url);
    setEditCode(link.code);
    setEditError(null);
  };

  const handleSaveEdit = async () => {
    if (!editingLink) return;
    setEditError(null);
    if (!editUrl.trim()) { setEditError("Please enter a URL."); return; }
    if (!isValidUrl(editUrl)) { setEditError("Please enter a valid URL."); return; }
    const newCode = editCode.trim();
    if (!newCode) { setEditError("Please enter a code."); return; }
    if (!isValidCode(newCode)) { setEditError("Invalid code format."); return; }
    setSaving(true);
    const { error: updateError } = await api.updateLink(editingLink.id, { original_url: editUrl.trim(), code: newCode });
    if (updateError) { setEditError(updateError.message || "Something went wrong."); setSaving(false); return; }
    toast({ title: "✓ Link Updated", description: `Short link /${newCode} has been updated.` });
    setEditingLink(null);
    setSaving(false);
    fetchLinks();
  };

  const copyShortUrl = (code: string) => {
    const shortUrl = `${window.location.origin}/${code}`;
    navigator.clipboard.writeText(shortUrl);
    toast({ title: "✓ Copied", description: shortUrl });
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

  if (authLoading || roleLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Verifying access...</p>
        </div>
      </div>
    );
  }

  if (!user || !isClient) return null;

  return (
    <>
      <div className="min-h-screen bg-muted/30 flex flex-col">
        <header className="bg-card/80 backdrop-blur-sm border-b sticky top-0 z-10">
          <div className="w-full px-3 sm:px-5 lg:px-8 xl:px-10 py-2 sm:py-3 lg:py-4">
            <div className="flex items-center justify-between">
              <Link to="/" className="flex items-center gap-2 sm:gap-3 hover:opacity-80 transition-opacity">
                <BrandLogo size="sm" showText={false} />
                <div className="hidden sm:block">
                  <h1 className="font-bold text-lg text-foreground">My Dashboard</h1>
                  <p className="text-xs text-muted-foreground">PaingThu Links</p>
                </div>
              </Link>
              <div className="flex items-center gap-2 sm:gap-3">
                <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="sm" asChild><Link to="/"><Home className="h-4 w-4" /></Link></Button></TooltipTrigger><TooltipContent>Go to Home</TooltipContent></Tooltip>
                <span className="text-sm text-muted-foreground hidden md:inline">{user.email}</span>
                <Button variant="outline" size="sm" onClick={handleSignOut}><LogOut className="h-4 w-4 sm:mr-2" /><span className="hidden sm:inline">Sign Out</span></Button>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full px-3 sm:px-5 lg:px-8 xl:px-10 py-4 sm:py-6 lg:py-8">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="w-full sm:w-auto overflow-x-auto flex-nowrap justify-start bg-muted/50 p-1 h-auto">
              <TabsTrigger value="links" className="gap-2 data-[state=active]:bg-background"><Link2 className="h-4 w-4" /><span className="hidden sm:inline">My Links</span></TabsTrigger>
              <TabsTrigger value="analytics" className="gap-2 data-[state=active]:bg-background"><ChartArea className="h-4 w-4" /><span className="hidden sm:inline">Analytics</span></TabsTrigger>
              <TabsTrigger value="profile" className="gap-2 data-[state=active]:bg-background"><User className="h-4 w-4" /><span className="hidden sm:inline">Profile</span></TabsTrigger>
            </TabsList>

            <TabsContent value="links" className="space-y-6 mt-0">
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <div className="bg-card border rounded-xl p-3 sm:p-4"><div className="flex items-center gap-2 sm:gap-3"><div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-primary/10 flex items-center justify-center"><Link2 className="h-4 w-4 sm:h-5 sm:w-5 text-primary" /></div><div><p className="text-xl sm:text-2xl font-bold text-foreground">{links.length}</p><p className="text-xs text-muted-foreground">My Links</p></div></div></div>
                <div className="bg-card border rounded-xl p-3 sm:p-4"><div className="flex items-center gap-2 sm:gap-3"><div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-accent/10 flex items-center justify-center"><BarChart3 className="h-4 w-4 sm:h-5 sm:w-5 text-accent" /></div><div><p className="text-xl sm:text-2xl font-bold text-foreground">{links.reduce((sum, l) => sum + l.click_count, 0)}</p><p className="text-xs text-muted-foreground">Total Clicks</p></div></div></div>
              </div>

              <div className="bg-card border rounded-2xl p-4 sm:p-6 shadow-sm">
                <div className="flex items-center gap-3 mb-4"><div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center"><Plus className="h-4 w-4 text-accent" /></div><div><h2 className="text-base sm:text-lg font-semibold">Create New Short Link</h2><p className="text-xs text-muted-foreground">Generate a new shortened URL</p></div></div>
                <form onSubmit={handleCreate} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2"><Label htmlFor="url">Original URL <span className="text-destructive">*</span></Label><Input ref={urlInputRef} id="url" type="url" placeholder="https://example.com/long-url" value={originalUrl} onChange={(e) => setOriginalUrl(e.target.value)} className="h-10" required /></div>
                    <div className="space-y-2"><Label htmlFor="code">Custom Code <span className="text-muted-foreground">(optional)</span></Label><Input id="code" placeholder="my-link" value={customCode} onChange={(e) => setCustomCode(e.target.value)} className="h-10" /></div>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3 border border-dashed"><p className="text-xs text-muted-foreground">Preview: <span className="font-mono">{previewUrl}</span></p></div>
                  {error && <div className="flex items-start gap-2 text-destructive bg-destructive/10 px-4 py-3 rounded-lg"><AlertCircle className="h-5 w-5 shrink-0" /><p className="text-sm">{error}</p></div>}
                  <Button type="submit" disabled={creating} className="gradient-primary text-white border-0">{creating ? "Creating..." : <><Plus className="h-4 w-4 mr-2" />Create</>}</Button>
                </form>
              </div>

              <div className="bg-card border rounded-2xl shadow-sm overflow-hidden">
                <div className="p-4 sm:p-6 border-b">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3"><div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center"><Link2 className="h-4 w-4 text-primary" /></div><div><h2 className="font-semibold">My Links <Badge variant="secondary" className="ml-2">{filteredAndSortedLinks.length}</Badge></h2><p className="text-xs text-muted-foreground">Manage your short URLs</p></div></div>
                    <div className="relative w-full sm:w-72"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input ref={searchInputRef} placeholder="Search..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10 h-10" /></div>
                  </div>
                  {selectedIds.size > 0 && <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg border mt-4"><span className="text-sm font-medium">{selectedIds.size} selected</span><div className="flex-1" /><Button variant="outline" size="sm" onClick={handleBulkCopy}><Copy className="h-4 w-4 mr-1" />Copy</Button><Button variant="destructive" size="sm" onClick={() => setBulkDeleteOpen(true)}><Trash2 className="h-4 w-4 mr-1" />Delete</Button></div>}
                </div>
                {loading ? <TableSkeleton rows={5} columns={7} /> : filteredAndSortedLinks.length === 0 ? <EmptyState hasSearchQuery={!!searchQuery} onClearSearch={() => setSearchQuery("")} /> : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader><TableRow className="bg-muted/30"><TableHead className="w-10"><Checkbox checked={isAllSelected} onCheckedChange={handleSelectAll} /></TableHead><SortableHeader field="code" currentSort={sortField} currentDirection={sortDirection} onSort={handleSort}>Code</SortableHeader><TableHead>Short Link</TableHead><TableHead>Original URL</TableHead><SortableHeader field="click_count" currentSort={sortField} currentDirection={sortDirection} onSort={handleSort} className="text-center">Clicks</SortableHeader><SortableHeader field="created_at" currentSort={sortField} currentDirection={sortDirection} onSort={handleSort}>Created</SortableHeader><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {paginatedLinks.map((link, i) => (
                          <TableRow key={link.id} className={`${i % 2 === 0 ? 'bg-background' : 'bg-muted/20'} ${selectedIds.has(link.id) ? 'bg-primary/5' : ''}`}>
                            <TableCell><Checkbox checked={selectedIds.has(link.id)} onCheckedChange={(c) => handleSelectOne(link.id, c as boolean)} /></TableCell>
                            <TableCell><code className="font-mono text-sm bg-muted px-2 py-1 rounded">{link.code}</code></TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">{window.location.origin}/{link.code}</TableCell>
                            <TableCell className="max-w-xs truncate text-sm">{link.original_url}</TableCell>
                            <TableCell className="text-center"><Badge variant={link.click_count > 0 ? "default" : "secondary"}>{link.click_count}</Badge></TableCell>
                            <TableCell className="text-sm text-muted-foreground whitespace-nowrap">{formatDate(link.created_at)}</TableCell>
                            <TableCell className="text-right"><div className="flex items-center justify-end gap-1"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => window.open(`/${link.code}`, '_blank')}><ExternalLink className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => copyShortUrl(link.code)}><Copy className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditDialog(link)}><Pencil className="h-4 w-4" /></Button><AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 hover:text-destructive"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete link?</AlertDialogTitle><AlertDialogDescription>This will permanently delete /{link.code}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(link.id, link.code)} className="bg-destructive text-destructive-foreground">Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></div></TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <PaginationControls currentPage={currentPage} totalPages={totalPages} pageSize={pageSize} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} totalItems={filteredAndSortedLinks.length} />
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="analytics" className="mt-0"><AnalyticsSection /></TabsContent>

            <TabsContent value="profile" className="mt-0">
              <div className="max-w-2xl">
                <div className="bg-card border rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center"><User className="h-8 w-8 text-primary" /></div>
                    <div><h2 className="text-xl font-semibold">{user.email}</h2><Badge variant="secondary" className="mt-1"><Shield className="h-3 w-3 mr-1" />Client</Badge></div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg"><Mail className="h-5 w-5 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">Email</p><p className="font-medium">{user.email}</p></div></div>
                    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg"><Link2 className="h-5 w-5 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">Total Links</p><p className="font-medium">{links.length}</p></div></div>
                    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg"><BarChart3 className="h-5 w-5 text-muted-foreground" /><div><p className="text-xs text-muted-foreground">Total Clicks</p><p className="font-medium">{links.reduce((sum, l) => sum + l.click_count, 0)}</p></div></div>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </main>
        <Footer />
      </div>

      <Dialog open={!!editingLink} onOpenChange={(o) => !o && setEditingLink(null)}>
        <DialogContent><DialogHeader><DialogTitle>Edit Link</DialogTitle><DialogDescription>Update the short link details</DialogDescription></DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2"><Label>Original URL</Label><Input value={editUrl} onChange={(e) => setEditUrl(e.target.value)} /></div>
            <div className="space-y-2"><Label>Code</Label><Input value={editCode} onChange={(e) => setEditCode(e.target.value)} /></div>
            {editPreviewUrl && <div className="bg-muted/50 rounded-lg p-3 border border-dashed"><p className="text-xs text-muted-foreground">Preview: <span className="font-mono">{editPreviewUrl}</span></p></div>}
            {editError && <div className="flex items-start gap-2 text-destructive bg-destructive/10 px-4 py-3 rounded-lg"><AlertCircle className="h-5 w-5" /><p className="text-sm">{editError}</p></div>}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setEditingLink(null)}>Cancel</Button><Button onClick={handleSaveEdit} disabled={saving} className="gradient-primary text-white border-0">{saving ? "Saving..." : "Save"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <BulkDeleteDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen} selectedCount={selectedIds.size} onConfirm={handleBulkDelete} isDeleting={bulkDeleting} />
    </>
  );
};

export default Dashboard;
