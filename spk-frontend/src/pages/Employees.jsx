import React, { useState, useEffect, useCallback } from 'react';
import {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  unwrapList,
  getApiError,
} from '../services/api';

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('add');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formName, setFormName] = useState('');
  const [formPosition, setFormPosition] = useState('');
  const [formDepartment, setFormDepartment] = useState('');
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getEmployees();
      setEmployees(unwrapList(res));
    } catch (err) {
      showToast(getApiError(err, 'Gagal memuat data karyawan.'), 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleOpenAdd = () => {
    setModalType('add');
    setFormName('');
    setFormPosition('');
    setFormDepartment('');
    setModalOpen(true);
  };

  const handleOpenEdit = (emp) => {
    setSelectedEmployee(emp);
    setModalType('edit');
    setFormName(emp.name);
    setFormPosition(emp.current_position);
    setFormDepartment(emp.department);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formName || !formPosition || !formDepartment) {
      showToast('Semua kolom formulir wajib diisi!', 'error');
      return;
    }

    const payload = {
      name: formName,
      current_position: formPosition,
      department: formDepartment,
    };

    setSubmitting(true);
    try {
      if (modalType === 'add') {
        await createEmployee(payload);
        showToast('Data karyawan baru berhasil ditambahkan!');
      } else {
        await updateEmployee(selectedEmployee.id, payload);
        showToast('Data karyawan berhasil diperbarui!');
      }
      setModalOpen(false);
      fetchEmployees();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus data karyawan "${name}"?`)) return;

    try {
      await deleteEmployee(id);
      showToast(`Karyawan "${name}" telah dihapus.`);
      fetchEmployees();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.name.toLowerCase().includes(search.toLowerCase()) ||
      String(emp.id).includes(search) ||
      emp.current_position?.toLowerCase().includes(search.toLowerCase()) ||
      emp.department?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Manajemen Karyawan</h1>
        <p className="page-subtitle">Kelola informasi data karyawan tetap dan kontrak untuk proses penilaian</p>
      </div>

      <div className="crud-actions">
        <div className="search-input-wrapper">
          <svg viewBox="0 0 24 24" fill="none" width="16" height="16">
            <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <input
            type="text"
            placeholder="Cari karyawan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="btn-primary-spk" onClick={handleOpenAdd}>
          <svg viewBox="0 0 24 24" fill="none" width="16" height="16">
            <line x1="12" y1="5" x2="12" y2="19" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          Tambah Karyawan
        </button>
      </div>

      <div className="table-container">
        <table className="spk-table">
          <thead>
            <tr>
              <th style={{ width: '60px' }}>No</th>
              <th style={{ width: '80px' }}>ID</th>
              <th>Nama Lengkap</th>
              <th>Jabatan</th>
              <th>Departemen</th>
              <th style={{ width: '120px', textAlign: 'center' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  Memuat data karyawan...
                </td>
              </tr>
            ) : filteredEmployees.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  Belum ada data karyawan ditemukan
                </td>
              </tr>
            ) : (
              filteredEmployees.map((emp, idx) => (
                <tr key={emp.id}>
                  <td>{idx + 1}</td>
                  <td><code>{emp.id}</code></td>
                  <td><strong>{emp.name}</strong></td>
                  <td>{emp.current_position}</td>
                  <td>{emp.department}</td>
                  <td>
                    <div className="table-actions" style={{ justifyContent: 'center' }}>
                      <button
                        className="btn-icon-action btn-icon-action--edit"
                        onClick={() => handleOpenEdit(emp)}
                        title="Edit Karyawan"
                      >
                        <svg viewBox="0 0 24 24" fill="none" width="16" height="16">
                          <path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </button>
                      <button
                        className="btn-icon-action btn-icon-action--delete"
                        onClick={() => handleDelete(emp.id, emp.name)}
                        title="Hapus Karyawan"
                      >
                        <svg viewBox="0 0 24 24" fill="none" width="16" height="16">
                          <polyline points="3 6 5 6 21 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          <line x1="10" y1="11" x2="10" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                          <line x1="14" y1="11" x2="14" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h3>{modalType === 'add' ? 'Tambah Karyawan Baru' : 'Edit Data Karyawan'}</h3>
              <button className="modal-close-btn" onClick={() => setModalOpen(false)}>
                <svg viewBox="0 0 24 24" fill="none" width="20" height="20">
                  <line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  <line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Nama Lengkap Karyawan</label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      placeholder="Masukkan nama lengkap..."
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Jabatan Pekerjaan</label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      placeholder="Contoh: Front Office Staff"
                      value={formPosition}
                      onChange={(e) => setFormPosition(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Departemen / Divisi</label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      placeholder="Contoh: Front Office"
                      value={formDepartment}
                      onChange={(e) => setFormDepartment(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary-spk"
                  onClick={() => setModalOpen(false)}
                  disabled={submitting}
                >
                  Batal
                </button>
                <button type="submit" className="btn-primary-spk" disabled={submitting}>
                  {submitting ? 'Menyimpan...' : modalType === 'add' ? 'Tambah Karyawan' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast-notification">
          <div className={`toast-icon toast-icon--${toast.type}`}>
            {toast.type === 'success' ? (
              <svg viewBox="0 0 24 24" fill="none" width="20" height="20">
                <polyline points="20 6 9 17 4 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" width="20" height="20">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                <line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                <line x1="12" y1="16" x2="12.01" y2="16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            )}
          </div>
          <span className="toast-text">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
