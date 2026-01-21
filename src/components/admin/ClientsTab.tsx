import { useState, useMemo } from "react";
import { api, ClientData, PendingInvite } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  Users, 
  Search, 
  UserPlus, 
  Trash2, 
  Link2, 
  BarChart3,
  AlertCircle,
  Loader2,
  RefreshCw,
  Clock,
  Send,
  X,
} from "lucide-react";
import { useEffect } from "react";

export const ClientsTab = () => {
  const [clients, setClients] = useState<ClientData[]>([]);
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  
  // Add client dialog state
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientPassword, setNewClientPassword] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  
  // Remove client dialog state
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
  const [clientToRemove, setClientToRemove] = useState<ClientData | null>(null);
  const [removing, setRemoving] = useState(false);
  
  // Cancel invite state
  const [cancellingInvite, setCancellingInvite] = useState<string | null>(null);
  
  const { toast } = useToast();

  const fetchClients = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const { data, error: fetchError } = await api.getClients();

      if (fetchError) {
        console.error("Fetch error:", fetchError);
        setError(fetchError.message || "Failed to fetch clients");
        setLoading(false);
        return;
      }

      setClients(data?.clients || []);
      setPendingInvites(data?.pendingInvites || []);
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelInvite = async (invite: PendingInvite) => {
    setCancellingInvite(invite.user_id);
    
    try {
      const { error: removeError } = await api.updateClientRole(invite.user_id, 'remove');

      if (removeError) {
        toast({
          title: "Error",
          description: removeError.message || "Failed to cancel invite",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "✓ Invite Cancelled",
        description: `Invitation to ${invite.email} has been cancelled`,
      });

      fetchClients();
    } catch (err) {
      console.error("Cancel error:", err);
      toast({
        title: "Error",
        description: "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setCancellingInvite(null);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  // Filter clients
  const filteredClients = useMemo(() => {
    if (!searchQuery.trim()) return clients;
    const query = searchQuery.toLowerCase();
    return clients.filter(
      (c) => c.email?.toLowerCase().includes(query) || c.user_id.toLowerCase().includes(query)
    );
  }, [clients, searchQuery]);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const handleAddClient = async () => {
    setAddError(null);
    
    if (!newClientEmail.trim()) {
      setAddError("Please enter an email address");
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newClientEmail.trim())) {
      setAddError("Please enter a valid email address");
      return;
    }

    if (!newClientPassword || newClientPassword.length < 6) {
      setAddError("Please enter a password (min 6 characters)");
      return;
    }

    setAdding(true);

    try {
      const { data, error: inviteError } = await api.inviteClient(newClientEmail.trim(), newClientPassword);

      if (inviteError) {
        console.error("Invite error:", inviteError);
        setAddError(inviteError.message || "Failed to invite client");
        setAdding(false);
        return;
      }

      // Show appropriate message
      if (data?.invited) {
        toast({
          title: "📧 Client Created",
          description: `Account created for ${newClientEmail}`,
        });
      } else {
        toast({
          title: "✓ Client Added",
          description: data?.message || `Client role assigned to ${newClientEmail}`,
        });
      }

      setAddDialogOpen(false);
      setNewClientEmail("");
      setNewClientPassword("");
      fetchClients();
    } catch (err) {
      console.error("Add error:", err);
      setAddError("Something went wrong");
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveClient = async () => {
    if (!clientToRemove) return;
    
    setRemoving(true);

    try {
      const { error: removeError } = await api.removeClient(clientToRemove.user_id);

      if (removeError) {
        console.error("Remove error:", removeError);
        toast({
          title: "Error",
          description: removeError.message || "Failed to remove client role",
          variant: "destructive",
        });
        setRemoving(false);
        return;
      }

      toast({
        title: "✓ Client Removed",
        description: `Client role removed from ${clientToRemove.email || "user"}`,
      });

      setRemoveDialogOpen(false);
      setClientToRemove(null);
      fetchClients();
    } catch (err) {
      console.error("Remove error:", err);
      toast({
        title: "Error",
        description: "Something went wrong",
        variant: "destructive",
      });
    } finally {
      setRemoving(false);
      setRemoveDialogOpen(false);
      setClientToRemove(null);
    }
  };

  const openRemoveDialog = (client: ClientData) => {
    setClientToRemove(client);
    setRemoveDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-card border rounded-xl p-3 sm:p-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Users className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold text-foreground">{clients.length}</p>
              <p className="text-xs text-muted-foreground">Total Clients</p>
            </div>
          </div>
        </div>
        <div className="bg-card border rounded-xl p-3 sm:p-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-accent/10 flex items-center justify-center">
              <Link2 className="h-4 w-4 sm:h-5 sm:w-5 text-accent" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold text-foreground">
                {clients.reduce((sum, c) => sum + c.link_count, 0)}
              </p>
              <p className="text-xs text-muted-foreground">Client Links</p>
            </div>
          </div>
        </div>
        <div className="bg-card border rounded-xl p-3 sm:p-4 col-span-2 sm:col-span-1">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-bold text-foreground">
                {clients.reduce((sum, c) => sum + c.total_clicks, 0)}
              </p>
              <p className="text-xs text-muted-foreground">Total Clicks</p>
            </div>
          </div>
        </div>
      </div>

      {/* Pending Invites Section */}
      {pendingInvites.length > 0 && (
        <div className="bg-card border rounded-2xl shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b bg-amber-500/5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-foreground">
                  Pending Invites
                  <Badge variant="secondary" className="ml-2 bg-amber-500/10 text-amber-600 border-amber-500/20">
                    {pendingInvites.length}
                  </Badge>
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Users who haven't completed registration yet
                </p>
              </div>
            </div>
          </div>

          {/* Pending Invites List */}
          <div className="divide-y">
            {pendingInvites.map((invite) => (
              <div
                key={invite.user_id}
                className="p-4 sm:px-6 flex items-center justify-between gap-4 hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0">
                    <Send className="h-4 w-4 text-amber-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{invite.email}</p>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>
                        Invited {formatDate(invite.invited_at)}
                      </span>
                      {invite.invited_by && (
                        <>
                          <span>•</span>
                          <span>by {invite.invited_by}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className="border-amber-500/50 text-amber-600 bg-amber-500/5">
                    Pending
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    onClick={() => handleCancelInvite(invite)}
                    disabled={cancellingInvite === invite.user_id}
                    aria-label={`Cancel invite for ${invite.email}`}
                  >
                    {cancellingInvite === invite.user_id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <X className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clients Table */}
      <div className="bg-card border rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 border-b">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Users className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-foreground">
                  Client Accounts
                  <Badge variant="secondary" className="ml-2">
                    {filteredClients.length}{searchQuery && ` of ${clients.length}`}
                  </Badge>
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground">Manage client users and their permissions</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-10"
                  aria-label="Search clients"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={fetchClients}
                disabled={loading}
                aria-label="Refresh clients"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
              <Button
                onClick={() => setAddDialogOpen(true)}
                className="gradient-primary text-white border-0"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Add Client
              </Button>
            </div>
          </div>
        </div>

        {/* Table Content */}
        {loading ? (
          <div className="p-8 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <AlertCircle className="h-8 w-8 mx-auto text-destructive mb-2" />
            <p className="text-destructive">{error}</p>
            <Button variant="outline" onClick={fetchClients} className="mt-4">
              Try Again
            </Button>
          </div>
        ) : filteredClients.length === 0 ? (
          <div className="p-8 text-center">
            <Users className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-muted-foreground">
              {searchQuery ? "No clients match your search" : "No clients yet"}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-center">Links</TableHead>
                  <TableHead className="text-center">Clicks</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients.map((client) => (
                  <TableRow key={client.user_id}>
                    <TableCell className="font-medium">{client.email || "—"}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary">{client.link_count}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline">{client.total_clicks.toLocaleString()}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatDate(client.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        onClick={() => openRemoveDialog(client)}
                        aria-label={`Remove ${client.email}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {/* Add Client Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Client</DialogTitle>
            <DialogDescription>
              Create a new client account with email and password.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Email</label>
              <Input
                type="email"
                placeholder="client@example.com"
                value={newClientEmail}
                onChange={(e) => setNewClientEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Password</label>
              <Input
                type="password"
                placeholder="Min 6 characters"
                value={newClientPassword}
                onChange={(e) => setNewClientPassword(e.target.value)}
              />
            </div>
            {addError && (
              <div className="flex items-start gap-2 text-destructive bg-destructive/10 px-4 py-3 rounded-lg">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <p className="text-sm font-medium">{addError}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddClient} disabled={adding} className="gradient-primary text-white border-0">
              {adding ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4 mr-2" />
                  Create Client
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Client Dialog */}
      <AlertDialog open={removeDialogOpen} onOpenChange={setRemoveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Client Role?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the client role from {clientToRemove?.email || "this user"}.
              They will no longer be able to access the client dashboard.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveClient}
              disabled={removing}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {removing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Removing...
                </>
              ) : (
                "Remove Role"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
