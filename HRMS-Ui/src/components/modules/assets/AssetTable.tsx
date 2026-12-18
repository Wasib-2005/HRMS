"use client";

import { useEffect, useState } from "react";
import { assetService } from "@/services/asset.service";
import employeeService from "@/services/employee.service";
import { AssetInterface, AssetAssignInterface } from "@/types/asset.types";
import DataTable, { Column } from "@/components/common/DataTable";
import Badge from "@/components/common/Badge";
import Can from "@/components/guards/Can";
import { FaPlus, FaLaptop } from "react-icons/fa6";

interface AssetTableProps {
  myAssetsOnly?: boolean;
}

export default function AssetTable({ myAssetsOnly = false }: AssetTableProps) {
  const [assets, setAssets] = useState<AssetInterface[]>([]);
  const [assignments, setAssignments] = useState<AssetAssignInterface[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadAssets = async () => {
    setLoading(true);
    setLoadError("");
    try {
      if (myAssetsOnly) {
        const response = await assetService.getMyAssets();
        const myAssignments = response?.data || [];
        const assignedAssets = new Map<string, AssetInterface>();
        for (const assignment of myAssignments) {
          if (typeof assignment.asset === "object" && assignment.asset) {
            assignedAssets.set(assignment.asset._id, assignment.asset);
          }
        }
        setAssignments(myAssignments);
        setAssets(Array.from(assignedAssets.values()));
      } else {
        const [assetsResponse, assignmentResponse] = await Promise.all([
          assetService.getAll(),
          assetService.getAssignments(),
        ]);
        setAssets(assetsResponse?.data || []);
        setAssignments(assignmentResponse?.data || []);
      }
    } catch (error) {
      setAssets([]);
      setAssignments([]);
      setLoadError(error instanceof Error ? error.message : "Unable to load assets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssets();
  }, []);

  const getAssignedQty = (assetId: string) =>
    assignments
      .filter((a) => {
        const id = typeof a.asset === "object" && a.asset !== null ? (a.asset as any)._id : a.asset;
        return id === assetId && a.status !== "returned";
      })
      .reduce((sum, a) => sum + (a.itemQty || 0), 0);

  const columns: Column<AssetInterface>[] = [
    {
      header: "Asset Name",
      accessorKey: "assetName",
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-sky-50 text-sky-600">
            <FaLaptop className="text-sm" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{row.assetName}</p>
            {row.description && <p className="text-xs text-slate-500">{row.description}</p>}
          </div>
        </div>
      ),
    },
    {
      header: "Serial Number",
      accessorKey: "serialNumber",
      cell: (row) => <span className="font-mono text-xs">{row.serialNumber || "N/A"}</span>,
    },
    myAssetsOnly
      ? {
          header: "Assigned quantity",
          cell: (row) => <span className="font-semibold">{getAssignedQty(row._id)}</span>,
        }
      : {
          header: "Total Stock",
          cell: (row) => {
            const assigned = getAssignedQty(row._id);
            return <span className="font-semibold">{(row.qty || 0) + assigned}</span>;
          },
        },
    ...(!myAssetsOnly
      ? [
          {
            header: "Total Assigned",
            cell: (row: AssetInterface) => (
              <span className="font-semibold text-amber-600">{getAssignedQty(row._id)}</span>
            ),
          },
          {
            header: "Remaining Qty",
            accessorKey: "qty" as const,
            cell: (row: AssetInterface) => <span className="font-semibold text-emerald-600">{row.qty}</span>,
          },
        ]
      : [
          {
            header: "Assigned since",
            cell: (row: AssetInterface) => {
              const assignedOn = assignments.find((item) => {
                const assetId = typeof item.asset === "object" && item.asset ? item.asset._id : item.asset;
                return assetId === row._id;
              })?.createdAt;
              return <span className="text-xs text-slate-600">{assignedOn ? new Date(assignedOn).toLocaleDateString() : "—"}</span>;
            },
          },
        ]),
    {
      header: "Status",
      accessorKey: "status",
      cell: (row) => {
        const assignmentStatus = assignments.find((item) => {
          const assetId = typeof item.asset === "object" && item.asset ? item.asset._id : item.asset;
          return assetId === row._id;
        })?.status;
        return <Badge status={myAssetsOnly ? assignmentStatus || row.status : row.status} />;
      },
    },
    ...(!myAssetsOnly
      ? [
          {
            header: "Actions",
            cell: (row: AssetInterface) => (
              <div className="flex items-center gap-2">
                <Can permission="updateAsset">
                  <button
                    type="button"
                    onClick={() => openEditAsset(row)}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                </Can>
                <Can permission="deleteAsset">
                  <button
                    type="button"
                    onClick={() => handleDeleteAsset(row._id)}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium border border-red-200 text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </Can>
              </div>
            ),
          },
        ]
      : []),
  ];

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [assetName, setAssetName] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [qty, setQty] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const openEditAsset = (asset: AssetInterface) => {
    setEditingAssetId(asset._id);
    setAssetName(asset.assetName);
    setSerialNumber(asset.serialNumber || "");
    setQty(asset.qty || 1);
    setFormError("");
    setIsModalOpen(true);
  };

  const handleDeleteAsset = async (id: string) => {
    await assetService.delete(id);
    const res = await assetService.getAll();
    if (res.data) setAssets(res.data);
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      const payload = {
        assetName: assetName.trim(),
        serialNumber: serialNumber.trim() || undefined,
        qty,
      };
      if (editingAssetId) {
        await assetService.update(editingAssetId, payload);
      } else {
        await assetService.create(payload);
      }
      setAssetName("");
      setSerialNumber("");
      setQty(1);
      setEditingAssetId(null);
      setIsModalOpen(false);
      const res = await assetService.getAll();
      if (res.data) setAssets(res.data);
    } catch (err: any) {
      setFormError(
        err?.response?.data?.message || err?.message || "Failed to save asset."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {myAssetsOnly ? "My Assigned Assets" : "Asset Inventory"}
          </h2>
          <p className="text-xs text-slate-500">
            {myAssetsOnly ? "Equipment and hardware currently assigned to you" : "Manage company physical devices and hardware"}
          </p>
        </div>

        {!myAssetsOnly && (
          <Can permission="createAsset">
            <button
              type="button"
              onClick={() => {
                setEditingAssetId(null);
                setAssetName("");
                setSerialNumber("");
                setQty(1);
                setFormError("");
                setIsModalOpen(true);
              }}
              className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition"
            >
              <FaPlus className="text-xs" />
              Add Asset
            </button>
          </Can>
        )}
      </div>

      {loadError && (
        <p role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {loadError}
        </p>
      )}
      <DataTable columns={columns} data={assets} isLoading={loading} emptyMessage={myAssetsOnly ? "No assets are assigned to you." : "No assets found."} />

      {!myAssetsOnly && (
        <AssetAssignmentsSection
          assets={assets}
          onRefreshAssets={async () => {
            const [res, assignRes] = await Promise.all([
              assetService.getAll(),
              assetService.getAssignments(),
            ]);
            if (res.data) setAssets(res.data);
            if (assignRes.data) setAssignments(assignRes.data);
          }}
        />
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {editingAssetId ? "Edit Asset" : "Add Asset"}
            </h3>
            {formError && (
              <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{formError}</p>
            )}
            <form onSubmit={handleCreateAsset} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Asset Name</label>
                <input
                  type="text"
                  required
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder="e.g. MacBook Pro 14"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Serial Number</label>
                  <input
                    type="text"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={qty === 0 ? "" : qty}
                    onChange={(e) =>
                      setQty(e.target.value === "" ? 0 : Number(e.target.value))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  {submitting ? "Adding..." : "Add Asset"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function AssetAssignmentsSection({
  assets,
  onRefreshAssets,
}: {
  assets: AssetInterface[];
  onRefreshAssets: () => Promise<void>;
}) {
  const [assignments, setAssignments] = useState<AssetAssignInterface[]>([]);
  const [employees, setEmployees] = useState<{ _id: string; name?: string; email?: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [itemQty, setItemQty] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadAssignments = async () => {
    setLoading(true);
    setError("");
    try {
      const [assignRes, empRes] = await Promise.all([
        assetService.getAssignments(),
        employeeService.getAll(),
      ]);
      setAssignments(assignRes.data || []);
      const empList = (empRes.data || []) as any[];
      setEmployees(empList);
      if (empList.length > 0 && !selectedUser) {
        setSelectedUser(empList[0]._id);
      }
      if (assets.length > 0 && !selectedAsset) {
        setSelectedAsset(assets[0]._id);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load assignments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssignments();
  }, [assets.length]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await assetService.assignAsset({
        asset: selectedAsset,
        user: selectedUser,
        itemQty,
      });
      setIsAssignOpen(false);
      await Promise.all([loadAssignments(), onRefreshAssets()]);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || "Failed to assign asset.");
    } finally {
      setSubmitting(false);
    }
  };

  const assignColumns: Column<AssetAssignInterface>[] = [
    {
      header: "Asset",
      cell: (row) => {
        const a = row.asset as any;
        return <span className="font-medium text-slate-900">{a?.assetName || a || "Asset"}</span>;
      },
    },
    {
      header: "Assigned To",
      cell: (row) => {
        const u = row.user as any;
        return <span className="text-slate-700">{u?.name || u?.email || u || "User"}</span>;
      },
    },
    {
      header: "Qty",
      accessorKey: "itemQty",
      cell: (row) => <span className="font-semibold">{row.itemQty}</span>,
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: (row) => <Badge status={row.status} />,
    },
    {
      header: "Actions",
      cell: (row) => (
        <div className="flex items-center gap-2">
          {row.status !== "returned" && (
            <Can permission="assignAsset">
              <button
                type="button"
                onClick={async () => {
                  await assetService.returnAsset(row._id);
                  await Promise.all([loadAssignments(), onRefreshAssets()]);
                }}
                className="px-2.5 py-1 rounded-lg text-xs font-medium border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              >
                Return
              </button>
            </Can>
          )}
          <Can permission="assignAsset">
            <button
              type="button"
              onClick={async () => {
                const nextQty = window.prompt("Enter new quantity:", String(row.itemQty));
                if (nextQty && Number(nextQty) > 0) {
                  await assetService.updateAssignment(row._id, { itemQty: Number(nextQty) });
                  await Promise.all([loadAssignments(), onRefreshAssets()]);
                }
              }}
              className="px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Edit
            </button>
          </Can>
          <Can permission="assignAsset">
            <button
              type="button"
              onClick={async () => {
                await assetService.deleteAssignment(row._id);
                await Promise.all([loadAssignments(), onRefreshAssets()]);
              }}
              className="px-2.5 py-1 rounded-lg text-xs font-medium border border-red-200 text-red-600 hover:bg-red-50"
            >
              Delete
            </button>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4 pt-6 border-t border-slate-200">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Asset Assignments</h3>
          <p className="text-xs text-slate-500">Assign physical assets to employees</p>
        </div>

        <Can permission="assignAsset">
          <button
            type="button"
            onClick={() => {
              setError("");
              if (assets.length > 0 && !selectedAsset) setSelectedAsset(assets[0]._id);
              setIsAssignOpen(true);
            }}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xs transition"
          >
            <FaPlus className="text-xs" />
            Assign Asset
          </button>
        </Can>
      </div>

      <DataTable
        columns={assignColumns}
        data={assignments}
        isLoading={loading}
        emptyMessage="No asset assignments found."
      />

      {isAssignOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">Assign Asset to User</h3>
            {error && (
              <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
            )}
            <form onSubmit={handleAssign} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Asset</label>
                <select
                  required
                  value={selectedAsset}
                  onChange={(e) => setSelectedAsset(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  {assets.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.assetName} (Available: {a.qty})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Employee</label>
                <select
                  required
                  value={selectedUser}
                  onChange={(e) => setSelectedUser(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.name || emp.email || emp._id}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Quantity</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={itemQty}
                  onChange={(e) => setItemQty(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAssignOpen(false)}
                  className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {submitting ? "Assigning..." : "Assign Asset"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
