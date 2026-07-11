import React, { useEffect, useMemo, useState } from "react";
import Sidebar from "../partials/Sidebar";
import Header from "../partials/Header";
import { useAuth } from "../utils/AuthContext";
import * as api from "../services/api";
import { FiEdit2, FiTrash2, FiUserCheck, FiUserX } from "react-icons/fi";

// shadcn
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function ShadcnSelect({
  value,
  onValueChange,
  placeholder,
  items,
  className = "",
}) {
  // Radix Select NO acepta value=""
  const safeValue = value === "" || value == null ? undefined : value;

  return (
    <Select value={safeValue} onValueChange={(v) => onValueChange?.(v)}>
      <SelectTrigger
        className={[
          "w-full rounded-lg",
          "bg-white dark:bg-gray-800",
          "border-gray-200 dark:border-gray-700",
          "text-gray-900 dark:text-gray-100",
          "focus:ring-2 focus:ring-[color:var(--accent)]/30",
          className,
        ].join(" ")}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>

      <SelectContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
        {items.map((it) => (
          <SelectItem key={it.value} value={it.value}>
            {it.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function UserModal({
  open,
  onClose,
  roles,
  initial,
  onSave,
  onSavePassword,
  onUploadPhoto,
  me,
}) {
  const isEdit = Boolean(initial?.id);

  const [form, setForm] = useState({
    role_id: initial?.role_id || (roles?.[0]?.id ?? 1),
    nombre: initial?.nombre || "",
    apellido: initial?.apellido || "",
    email: initial?.email || "",
    telefono_corporativo: initial?.telefono_corporativo || "",
    cargo: initial?.cargo || "",
    estatus: initial?.estatus ?? 1,
    photo: initial?.photo || "",
    photo_dir: initial?.photo_dir || "",
  });

  const [password, setPassword] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm({
      role_id: initial?.role_id || (roles?.[0]?.id ?? 1),
      nombre: initial?.nombre || "",
      apellido: initial?.apellido || "",
      email: initial?.email || "",
      telefono_corporativo: initial?.telefono_corporativo || "",
      cargo: initial?.cargo || "",
      estatus: initial?.estatus ?? 1,
      photo: initial?.photo || "",
      photo_dir: initial?.photo_dir || "",
    });
    setPassword("");
    setPhotoFile(null);
    setPhotoPreview("");
  }, [open, initial, roles]);

  if (!open) return null;

  const field = (k) => ({
    value: form[k] ?? "",
    onChange: (e) => setForm((s) => ({ ...s, [k]: e.target.value })),
  });

  const roleItems = (roles || []).map((r) => ({
    value: String(r.id),
    label: `${r.nombre} (ID ${r.id})`,
  }));

  const statusItems = [
    { value: "1", label: "Activo" },
    { value: "0", label: "Inactivo" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-gray-900/50" onClick={onClose} />
      <div className="relative w-full max-w-3xl rounded-2xl bg-white dark:bg-gray-800 shadow-lg border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {isEdit ? "Editar usuario" : "Crear usuario"}
          </h2>
          <button
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 cursor-pointer"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Rol
            </label>

            <ShadcnSelect
              value={String(form.role_id)}
              onValueChange={(v) =>
                setForm((s) => ({ ...s, role_id: Number(v) }))
              }
              placeholder="Selecciona un rol"
              items={roleItems}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Status
            </label>

            <ShadcnSelect
              value={String(Number(form.estatus))}
              onValueChange={(v) =>
                setForm((s) => ({ ...s, estatus: Number(v) }))
              }
              placeholder="Selecciona status"
              items={statusItems}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Nombre
            </label>
            <input
              className="form-input w-full rounded-lg"
              placeholder="Nombre"
              {...field("nombre")}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Apellido
            </label>
            <input
              className="form-input w-full rounded-lg"
              placeholder="Apellido"
              {...field("apellido")}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Correo
            </label>
            <input
              className="form-input w-full rounded-lg"
              placeholder="correo@dominio.com"
              {...field("email")}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Teléfono corporativo
            </label>
            <input
              className="form-input w-full rounded-lg"
              placeholder="+1 787..."
              {...field("telefono_corporativo")}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Cargo
            </label>
            <input
              className="form-input w-full rounded-lg"
              placeholder="Gerente, Ejecutivo..."
              {...field("cargo")}
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Foto
            </label>

            <div className="flex items-center gap-3">
              <input
                type="file"
                accept="image/*"
                className="block w-full text-sm"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setPhotoFile(f);
                  setPhotoPreview(f ? URL.createObjectURL(f) : "");
                }}
              />

              {initial?.id ? (
                <button
                  className="btn bg-gray-900 text-gray-100 hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900"
                  onClick={() => onUploadPhoto(photoFile)}
                  disabled={!photoFile}
                >
                  Subir
                </button>
              ) : (
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  Guarda primero el usuario para poder subir la foto.
                </span>
              )}
            </div>

            <div className="mt-3 flex items-center gap-3">
              <div className="h-14 w-14 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/20">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-xs text-gray-400">
                    sin foto
                  </div>
                )}
              </div>

              <div className="text-xs text-gray-500 dark:text-gray-400">
                <div>
                  <b>photo:</b> {form.photo || "-"}
                </div>
                <div>
                  <b>photo_dir:</b> {form.photo_dir || "-"}
                </div>
              </div>
            </div>
          </div>

          {!isEdit && (
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
                Contraseña
              </label>
              <input
                className="form-input w-full rounded-lg"
                type="password"
                placeholder="Escríbe tu contraseña (min 8 caracteres)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}

          {isEdit && (
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
                Cambiar contraseña
              </label>
              <div className="flex gap-2">
                <input
                  className="form-input w-full rounded-lg"
                  type="password"
                  placeholder="Nueva contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  className="btn bg-gray-900 text-gray-100 hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900"
                  onClick={() => onSavePassword(password)}
                >
                  Guardar
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-end gap-2">
          <button
            className="btn border-gray-200 dark:border-gray-700"
            onClick={onClose}
          >
            Cancelar
          </button>
          <button
            className="btn bg-violet-600 hover:bg-violet-700 text-white"
            onClick={() => onSave(form, password)}
          >
            {isEdit ? "Guardar cambios" : "Crear usuario"}
          </button>
        </div>
      </div>
    </div>
  );
}

function PermissionsModal({
  open,
  onClose,
  roles,
  users,
  permissions,
  roleCodes,
  selectedRole,
  setSelectedRole,
  selectedUser,
  setSelectedUser,
  userOverrides,
  loadingUserPermissions,
  onToggleRolePermission,
  onSetUserOverride,
  onSaveRole,
  onSaveUser,
}) {
  if (!open) return null;

  const roleItems = roles.filter((r) => Number(r.id) !== 1);
  const selectedUserLabel = users.find((u) => String(u.id) === String(selectedUser));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-3 sm:px-4 py-4">
      <div className="absolute inset-0 bg-gray-950/60" onClick={onClose} />
      <div className="relative w-full max-w-6xl max-h-[92dvh] overflow-hidden rounded-3xl bg-white dark:bg-gray-900 shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-gray-900 dark:text-white">Permisos y accesos</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Configura permisos base por rol y excepciones individuales.</p>
          </div>
          <button className="btn-sm border-gray-200 dark:border-gray-700" onClick={onClose}>Cerrar</button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 overflow-y-auto">
          <section className="p-5 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>
                <h3 className="font-black text-gray-900 dark:text-white">Permisos por rol</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">Master conserva acceso total.</p>
              </div>
              <select className="form-select rounded-xl" value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)}>
                <option value="">Selecciona rol</option>
                {roleItems.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {permissions.map((p) => (
                <label key={p.code} className="flex items-start gap-3 rounded-2xl border border-gray-200 dark:border-gray-700 p-3 bg-gray-50/70 dark:bg-gray-950/40">
                  <input
                    type="checkbox"
                    className="mt-1 rounded"
                    checked={roleCodes.has(p.code)}
                    disabled={!selectedRole}
                    onChange={() => onToggleRolePermission(p.code)}
                  />
                  <span>
                    <span className="block text-sm font-bold text-gray-900 dark:text-gray-100">{p.nombre}</span>
                    <span className="block text-[11px] text-gray-500 dark:text-gray-400">{p.code}</span>
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-4 flex justify-end">
              <button className="btn bg-gray-900 text-white dark:bg-white dark:text-gray-900" disabled={!selectedRole} onClick={onSaveRole}>Guardar permisos del rol</button>
            </div>
          </section>

          <section className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>
                <h3 className="font-black text-gray-900 dark:text-white">Permisos individuales</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">Cada permiso puede heredar, permitir o denegar.</p>
              </div>
              <select className="form-select rounded-xl" value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)}>
                <option value="">Selecciona usuario</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.nombre} {u.apellido} - {u.email}</option>)}
              </select>
            </div>

            {selectedUser ? (
              <div className="mb-3 text-xs text-gray-500 dark:text-gray-400">
                Editando overrides para <b>{selectedUserLabel?.email}</b>
              </div>
            ) : null}

            <div className="space-y-2">
              {permissions.map((p) => {
                const value = userOverrides[p.code];
                return (
                  <div key={p.code} className="rounded-2xl border border-gray-200 dark:border-gray-700 p-3 bg-gray-50/70 dark:bg-gray-950/40">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-gray-900 dark:text-gray-100">{p.nombre}</div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">{p.code}</div>
                      </div>
                      <select
                        className="form-select rounded-xl sm:w-36"
                        value={value === undefined ? "inherit" : String(value)}
                        disabled={!selectedUser || loadingUserPermissions}
                        onChange={(e) => onSetUserOverride(p.code, e.target.value)}
                      >
                        <option value="inherit">Heredar</option>
                        <option value="1">Permitir</option>
                        <option value="0">Denegar</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex justify-end">
              <button className="btn bg-gray-900 text-white dark:bg-white dark:text-gray-900" disabled={!selectedUser} onClick={onSaveUser}>Guardar permisos del usuario</button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function Users() {
  const { token, user: me } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [rolePermissionRows, setRolePermissionRows] = useState([]);

  const [q, setQ] = useState("");
  const [estatus, setEstatus] = useState("");
  const [roleId, setRoleId] = useState("");

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [permissionsOpen, setPermissionsOpen] = useState(false);
  const [selectedRoleForPermissions, setSelectedRoleForPermissions] = useState("");
  const [selectedUserForPermissions, setSelectedUserForPermissions] = useState("");
  const [rolePermissionCodes, setRolePermissionCodes] = useState(new Set());
  const [userOverrides, setUserOverrides] = useState({});
  const [loadingUserPermissions, setLoadingUserPermissions] = useState(false);

  const roleMap = useMemo(() => {
    const m = new Map();
    roles.forEach((r) => m.set(r.id, r));
    return m;
  }, [roles]);

  async function bootstrap() {
    setErr("");
    setLoading(true);
    try {
      const r = await api.listRoles(token);
      setRoles(r.roles || []);
      const p = await api.listPermissions(token);
      setPermissions(p.permissions || []);
      setRolePermissionRows(p.rolePermissions || []);
      const u = await api.listUsers(token, {});
      setUsers(u.users || []);
    } catch (e) {
      setErr(e.message || "Error cargando data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSearch() {
    setErr("");
    setLoading(true);
    try {
      const u = await api.listUsers(token, { q, estatus, role_id: roleId });
      setUsers(u.users || []);
    } catch (e) {
      setErr(e.message || "Error buscando");
    } finally {
      setLoading(false);
    }
  }

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openPermissions() {
    setPermissionsOpen(true);
    const firstRole = roles.find((r) => Number(r.id) !== 1);
    if (!selectedRoleForPermissions && firstRole) setSelectedRoleForPermissions(String(firstRole.id));
  }

  function openEdit(u) {
    setEditing(u);
    setModalOpen(true);
  }

  async function uploadPhoto(file) {
    setErr("");
    try {
      if (!editing?.id) throw new Error("Primero guarda el usuario.");
      if (!file) throw new Error("Selecciona un archivo.");

      const r = await api.uploadUserPhoto(token, editing.id, file);

      setEditing((s) => ({ ...s, photo: r.photo, photo_dir: r.photo_dir }));
      setErr("Foto actualizada ✅");
      setTimeout(() => setErr(""), 1500);

      await onSearch();
    } catch (e) {
      setErr(e.message || "Error subiendo foto");
    }
  }

  async function saveUser(form, password) {
    setErr("");
    try {
      if (editing?.id) {
        await api.updateUser(token, editing.id, form);
      } else {
        if (!password) throw new Error("La contraseña es requerida al crear.");
        await api.createUser(token, { ...form, password });
      }
      setModalOpen(false);
      await onSearch();
    } catch (e) {
      setErr(e.message || "Error guardando");
    }
  }

  async function savePassword(password) {
    setErr("");
    try {
      if (!editing?.id) return;
      if (!password) throw new Error("Escribe una contraseña.");
      await api.updateUserPassword(token, editing.id, password);
      setErr("Contraseña actualizada ✅");
      setTimeout(() => setErr(""), 1500);
    } catch (e) {
      setErr(e.message || "Error cambiando contraseña");
    }
  }

  async function toggleStatus(u) {
    setErr("");
    try {
      await api.setUserStatus(token, u.id, u.estatus ? 0 : 1);
      await onSearch();
    } catch (e) {
      setErr(e.message || "Error cambiando status");
    }
  }

  async function removeUser(u) {
    try {
      if (!me || Number(me.role_id) !== 1) return;
      if (
        !window.confirm(
          `¿Eliminar el usuario ${u.email}? Esto no se puede deshacer.`,
        )
      )
        return;

      await api.deleteUser(token, u.id);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
    } catch (e) {
      setErr(e.message || "Error eliminando usuario");
    }
  }

  useEffect(() => {
    if (!selectedRoleForPermissions) {
      setRolePermissionCodes(new Set());
      return;
    }
    setRolePermissionCodes(
      new Set(
        rolePermissionRows
          .filter((r) => String(r.role_id) === String(selectedRoleForPermissions))
          .map((r) => r.code),
      ),
    );
  }, [selectedRoleForPermissions, rolePermissionRows]);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!selectedUserForPermissions) {
        setUserOverrides({});
        return;
      }
      setLoadingUserPermissions(true);
      try {
        const data = await api.getUserPermissions(token, selectedUserForPermissions);
        if (cancelled) return;
        const next = {};
        (data.overrides || []).forEach((o) => {
          next[o.code] = Number(o.allowed) === 1 ? 1 : 0;
        });
        setUserOverrides(next);
      } catch (e) {
        setErr(e.message || "Error cargando permisos del usuario");
      } finally {
        if (!cancelled) setLoadingUserPermissions(false);
      }
    }
    run();
    return () => {
      cancelled = true;
    };
  }, [selectedUserForPermissions, token]);

  function toggleRolePermission(code) {
    setRolePermissionCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  }

  function setUserOverride(code, value) {
    setUserOverrides((prev) => {
      const next = { ...prev };
      if (value === "inherit") delete next[code];
      else next[code] = Number(value) === 1 ? 1 : 0;
      return next;
    });
  }

  async function saveRolePermissions() {
    setErr("");
    try {
      await api.saveRolePermissions(token, selectedRoleForPermissions, [...rolePermissionCodes]);
      const p = await api.listPermissions(token);
      setRolePermissionRows(p.rolePermissions || []);
      setErr("Permisos del rol actualizados");
      setTimeout(() => setErr(""), 1500);
    } catch (e) {
      setErr(e.message || "Error guardando permisos del rol");
    }
  }

  async function saveUserPermissions() {
    setErr("");
    try {
      const overrides = Object.entries(userOverrides).map(([code, allowed]) => ({ code, allowed }));
      await api.saveUserPermissions(token, selectedUserForPermissions, overrides);
      setErr("Permisos del usuario actualizados");
      setTimeout(() => setErr(""), 1500);
    } catch (e) {
      setErr(e.message || "Error guardando permisos del usuario");
    }
  }

  const roleItems = (roles || []).map((r) => ({
    value: String(r.id),
    label: `${r.nombre} (ID ${r.id})`,
  }));

  const statusFilterItems = [
    { value: "1", label: "Activos" },
    { value: "0", label: "Inactivos" },
  ];

  const roleFilterItems = roleItems; // sin "Todos"

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-gray-950">
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <div className="relative flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        <main className="grow">
          <div className="px-4 sm:px-6 lg:px-8 py-8 w-full max-w-9xl mx-auto">
            <div className="sm:flex sm:justify-between sm:items-center mb-6">
              <div className="mb-4 sm:mb-0">
                <h1 className="text-2xl md:text-3xl text-gray-800 dark:text-gray-100 font-bold">
                  Usuarios
                </h1>
              </div>

              <div className="flex gap-2">
                <button
                  className="btn border-gray-200 dark:border-gray-700 cursor-pointer"
                  onClick={openPermissions}
                >
                  Permisos
                </button>
                <button
                  className="btn bg-accent-cos hover:bg-accent-2 text-white cursor-pointer"
                  onClick={openCreate}
                >
                  Crear Usuario
                </button>
              </div>
            </div>

            {err ? (
              <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-200 dark:border-red-800/50">
                {err}
              </div>
            ) : null}

            <div className="mb-4 grid grid-cols-1 md:grid-cols-5 gap-3">
              <input
                className="form-input rounded-lg"
                placeholder="Buscar (email, nombre, tel, cargo)..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />

              {/* Status filter (shadcn) */}
              <ShadcnSelect
                value={estatus}
                onValueChange={(v) => setEstatus(v)}
                placeholder="Todos (status)"
                items={statusFilterItems}
                className="h-[42px]"
              />

              {/* Role filter (shadcn) */}
              <ShadcnSelect
                value={roleId}
                onValueChange={(v) => setRoleId(v)}
                placeholder="Todos (roles)"
                items={roleFilterItems}
                className="h-[42px]"
              />

              <button
                className="btn bg-gray-900 text-gray-100 hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 cursor-pointer"
                onClick={onSearch}
              >
                Buscar
              </button>
              <button
                className="btn flex-1 border-gray-200 dark:border-gray-700 cursor-pointer"
                onClick={() => {
                  setQ("");
                  setEstatus("");
                  setRoleId("");
                  onSearch(); // opcional
                }}
              >
                Limpiar Filtros
              </button>
            </div>

            <div className="bg-white dark:bg-gray-800 shadow-xs rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="table-auto w-full">
                  <thead className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/20 border-b border-gray-200 dark:border-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-left">Usuario</th>
                      <th className="px-4 py-3 text-left">Rol</th>
                      <th className="px-4 py-3 text-left">Teléfono</th>
                      <th className="px-4 py-3 text-left">Cargo</th>
                      <th className="px-4 py-3 text-left">Status</th>
                      <th className="px-4 py-3 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-gray-200 dark:divide-gray-700">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-gray-900 dark:text-gray-100">
                            {u.nombre} {u.apellido}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {u.email}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-gray-800 dark:text-gray-100">
                            {u.role_nombre ||
                              roleMap.get(u.role_id)?.nombre ||
                              `ID ${u.role_id}`}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                          {u.telefono_corporativo || "-"}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-200">
                          {u.cargo || "-"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${
                              Number(u.estatus) === 1
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200"
                                : "bg-gray-100 text-gray-700 dark:bg-gray-700/40 dark:text-gray-200"
                            }`}
                          >
                            {Number(u.estatus) === 1 ? "Activo" : "Inactivo"}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              className="cursor-pointer relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                              onClick={() => openEdit(u)}
                              aria-label="Editar"
                            >
                              <FiEdit2 size={18} />
                              <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 text-white text-xs px-2 py-1 opacity-0 group-hover:opacity-100 transition">
                                Editar
                              </span>
                            </button>

                            {Number(u.estatus) === 1 ? (
                              <button
                                className="cursor-pointer relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                                onClick={() => toggleStatus(u)}
                                aria-label="Desactivar"
                              >
                                <FiUserX size={18} />
                                <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 text-white text-xs px-2 py-1 opacity-0 group-hover:opacity-100 transition">
                                  Desactivar
                                </span>
                              </button>
                            ) : (
                              <button
                                className="cursor-pointer relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition"
                                onClick={() => toggleStatus(u)}
                                aria-label="Activar"
                              >
                                <FiUserCheck size={18} />
                                <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 text-white text-xs px-2 py-1 opacity-0 group-hover:opacity-100 transition">
                                  Activar
                                </span>
                              </button>
                            )}

                            {Number(me?.role_id) === 1 && u.id !== me?.id && (
                              <button
                                className="cursor-pointer relative group inline-flex items-center justify-center h-9 w-9 rounded-lg border border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                                onClick={() => removeUser(u)}
                                aria-label="Eliminar"
                              >
                                <FiTrash2 size={18} />
                                <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-gray-900 text-white text-xs px-2 py-1 opacity-0 group-hover:opacity-100 transition">
                                  Eliminar
                                </span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!users.length && (
                      <tr>
                        <td
                          className="px-4 py-6 text-center text-gray-500 dark:text-gray-400"
                          colSpan={6}
                        >
                          {loading ? "Cargando..." : "Sin resultados"}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </main>

        <UserModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          roles={roles}
          initial={editing}
          onSave={saveUser}
          onSavePassword={savePassword}
          onUploadPhoto={uploadPhoto}
          me={me}
        />
        <PermissionsModal
          open={permissionsOpen}
          onClose={() => setPermissionsOpen(false)}
          roles={roles}
          users={users}
          permissions={permissions}
          roleCodes={rolePermissionCodes}
          selectedRole={selectedRoleForPermissions}
          setSelectedRole={setSelectedRoleForPermissions}
          selectedUser={selectedUserForPermissions}
          setSelectedUser={setSelectedUserForPermissions}
          userOverrides={userOverrides}
          loadingUserPermissions={loadingUserPermissions}
          onToggleRolePermission={toggleRolePermission}
          onSetUserOverride={setUserOverride}
          onSaveRole={saveRolePermissions}
          onSaveUser={saveUserPermissions}
        />
      </div>
    </div>
  );
}
