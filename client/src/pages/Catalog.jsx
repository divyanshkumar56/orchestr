import { useEffect, useState } from "react";
import { Building2, Cpu, Plus, Search, Edit2, Shield } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import api, { errMsg } from "../api/client";
import { PageHeader, Modal, Select, Spinner, EmptyState, LoadingGrid } from "../components/ui";

export default function Catalog() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user.role === "admin";

  const [resources, setResources] = useState([]);
  const [incharges, setIncharges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    type: "venue",
    building: "Main Block",
    capacity: 100,
    inchargeId: "",
    isActive: true,
  });

  async function loadData() {
    try {
      setLoading(true);
      const [resRes, inchargesRes] = await Promise.all([
        api.get("/resources"),
        isAdmin ? api.get("/users?role=incharge") : Promise.resolve({ data: { users: [] } }),
      ]);
      setResources(resRes.data.resources || []);
      setIncharges(inchargesRes.data.users || []);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function handleOpenAdd() {
    setEditingResource(null);
    setForm({
      name: "",
      type: "venue",
      building: "Main Block",
      capacity: 50,
      inchargeId: incharges[0]?._id || "",
      isActive: true,
    });
    setModalOpen(true);
  }

  function handleOpenEdit(r) {
    setEditingResource(r);
    setForm({
      name: r.name,
      type: r.type,
      building: r.building,
      capacity: r.capacity,
      inchargeId: r.inchargeId?._id || r.inchargeId,
      isActive: r.isActive,
    });
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const capacityNum = Number(form.capacity);
    if (!Number.isFinite(capacityNum) || capacityNum < 1) {
      toast.error("Capacity must be at least 1");
      return;
    }
    const payload = { ...form, capacity: capacityNum };
    setSaving(true);
    try {
      if (editingResource) {
        await api.patch(`/resources/${editingResource._id}`, payload);
        toast.success(`Resource "${form.name}" updated`);
      } else {
        await api.post("/resources", payload);
        toast.success(`Resource "${form.name}" added to catalog`);
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  }

  const filtered = resources.filter((r) => {
    const matchesType = filterType === "all" || r.type === filterType;
    const matchesSearch =
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.building.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  return (
    <div>
      <PageHeader
        eyebrow="Catalog"
        title="Venue & Resource Catalog"
        subtitle="Official campus spaces and shared event equipment with assigned in-charges."
        actions={
          isAdmin && (
            <button id="add-resource-btn" onClick={handleOpenAdd} className="btn btn-primary">
              <Plus className="h-4 w-4" /> Add Resource
            </button>
          )
        }
      />

      {/* Filter and Search Bar */}
      <div className="mb-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
        <div className="inline-flex w-full items-center gap-1 rounded-xl border border-zinc-800 bg-carbon-900 p-1 shadow-card sm:w-auto">
          {[
            { key: "all", label: `All (${resources.length})` },
            {
              key: "venue",
              label: `Venues (${resources.filter((r) => r.type === "venue").length})`,
              icon: Building2,
            },
            {
              key: "equipment",
              label: `Equipment (${resources.filter((r) => r.type === "equipment").length})`,
              icon: Cpu,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setFilterType(tab.key)}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition sm:flex-none ${
                  filterType === tab.key
                    ? "bg-zinc-100 font-semibold text-zinc-950"
                    : "text-zinc-400 hover:bg-carbon-800 hover:text-zinc-100"
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            placeholder="Search venue, lab, or gear..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input py-2 pl-9 text-xs"
          />
        </div>
      </div>

      {/* Catalog Grid */}
      {loading ? (
        <LoadingGrid count={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No resources found"
          message="Try adjusting your filter or search query."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => {
            const isVenue = r.type === "venue";
            return (
              <div
                key={r._id}
                className="glass glass-hover flex h-full flex-col justify-between p-5"
              >
                <div>
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <span
                      className={`rounded-lg p-2 ring-1 ${
                        isVenue
                          ? "bg-amber-500/10 text-amber-300 ring-amber-500/20"
                          : "bg-sky-500/10 text-sky-300 ring-sky-500/20"
                      }`}
                    >
                      {isVenue ? <Building2 className="h-4 w-4" /> : <Cpu className="h-4 w-4" />}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-medium ring-1 ring-inset ${
                          r.isActive
                            ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/25"
                            : "bg-rose-500/10 text-rose-300 ring-rose-500/25"
                        }`}
                      >
                        {r.isActive ? "Active" : "Inactive"}
                      </span>
                      {isAdmin && (
                        <button
                          onClick={() => handleOpenEdit(r)}
                          className="rounded-md p-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
                          title="Edit Resource"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base font-semibold text-zinc-100">{r.name}</h3>
                  <p className="mt-0.5 text-xs text-zinc-400">{r.building}</p>
                </div>

                <div className="mt-5 space-y-2 border-t border-zinc-800/80 pt-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-400">
                      {isVenue ? "Physical Capacity" : "Available Stock"}
                    </span>
                    <span className="font-mono font-semibold text-zinc-100 tabular-nums">
                      {r.capacity}{" "}
                      {isVenue
                        ? r.capacity === 1
                          ? "seat"
                          : "seats"
                        : r.capacity === 1
                        ? "unit"
                        : "units"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1 text-zinc-400">
                      <Shield className="h-3 w-3 text-sky-400" /> In-Charge
                    </span>
                    <span className="font-medium text-zinc-200">
                      {r.inchargeId?.name || "Unassigned"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Resource Modal */}
      {isAdmin && (
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingResource ? `Edit "${editingResource.name}"` : "Add New Resource"}
          footer={
            <>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn btn-ghost btn-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="resource-form"
                disabled={saving}
                className="btn btn-primary btn-sm"
              >
                {saving ? <Spinner /> : null}
                {editingResource ? "Save Changes" : "Create Resource"}
              </button>
            </>
          }
        >
          <form id="resource-form" onSubmit={handleSave} className="space-y-4 text-sm">
            <div>
              <label className="label">Resource Name</label>
              <input
                className="input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Explore Stars Auditorium"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Resource Type</label>
                <Select
                  value={form.type}
                  onChange={(nextType) => setForm({ ...form, type: nextType })}
                  disabled={Boolean(editingResource)}
                  options={[
                    {
                      value: "venue",
                      label: "Venue (Room)",
                      sublabel: "Auditorium, hall, lab, or ground",
                      icon: Building2,
                    },
                    {
                      value: "equipment",
                      label: "Equipment (Gear)",
                      sublabel: "Shared AV or lab units",
                      icon: Cpu,
                    },
                  ]}
                />
              </div>
              <div>
                <label className="label">
                  {form.type === "venue" ? "Seat Capacity" : "Unit Count"}
                </label>
                <input
                  type="number"
                  min="1"
                  className="input"
                  required
                  value={form.capacity}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      capacity: e.target.value === "" ? "" : Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <div>
              <label className="label">Building / Location</label>
              <input
                className="input"
                required
                value={form.building}
                onChange={(e) => setForm({ ...form, building: e.target.value })}
                placeholder="e.g. Turing Block"
              />
            </div>

            <div>
              <label className="label">Assigned Venue In-Charge</label>
              <Select
                value={form.inchargeId}
                placeholder="Select In-Charge Faculty..."
                onChange={(nextIncharge) => setForm({ ...form, inchargeId: nextIncharge })}
                options={incharges.map((inc) => ({
                  value: inc._id,
                  label: inc.name,
                  sublabel: `${inc.email} · ${inc.department}`,
                  icon: Shield,
                }))}
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                id="is-active-toggle"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="rounded border-zinc-700 bg-carbon-950 text-amber-400 focus:ring-amber-400/20"
              />
              <label htmlFor="is-active-toggle" className="text-xs text-zinc-300">
                Resource is active and available for club bookings
              </label>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
