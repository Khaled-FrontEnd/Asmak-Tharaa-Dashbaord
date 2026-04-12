// src/components/Coupon/CouponList.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";
import { Grid } from "react-loader-spinner";
import { Button } from "@mui/joy";
import {
  Modal,
  ModalDialog,
  Typography,
  FormControl,
  FormLabel,
  Input,
  Box,
  Table,
  Select,
  Option,
  Alert,
  Chip
} from "@mui/joy";
import { Edit, Delete, Add, ContentCopy } from '@mui/icons-material';
import CouponForm from './CouponForm';
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

const CouponList = () => {
  const { t } = useTranslation();
  const [coupons, setCoupons] = useState([]);
  const [openForm, setOpenForm] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openSnackbar, setOpenSnackbar] = useState(false);
  const [selectedCoupon, setSelectedCoupon] = useState(null);
  const [isEdit, setIsEdit] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const API_BASE_URL = "https://tharaa.premiumasp.net/api";

  // دالة لجلب التوكن
  const getToken = () => {
    const tokenData = localStorage.getItem("token");
    if (tokenData) {
      try {
        return JSON.parse(tokenData);
      } catch (error) {
        return tokenData;
      }
    }
    return null;
  };

  // جلب جميع الكوبونات
  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const token = getToken();
      
      const response = await axios.get(`${API_BASE_URL}/Coupon/all`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      setCoupons(response.data.data || []);
    } catch (error) {
      console.error('Error fetching coupons:', error);
      toast.error(t('coupon.fetchError') || 'Failed to fetch coupons');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleCreate = () => {
    setSelectedCoupon(null);
    setIsEdit(false);
    setOpenForm(true);
  };

  const handleEdit = (coupon) => {
    setSelectedCoupon(coupon);
    setIsEdit(true);
    setOpenForm(true);
  };

  const handleDeleteClick = (coupon) => {
    setSelectedCoupon(coupon);
    setOpenDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      const token = getToken();
      
      await axios.delete(`${API_BASE_URL}/Coupon/delete/${selectedCoupon.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      showSnackbar(t('coupon.deleteSuccess') || 'Coupon deleted successfully');
      fetchCoupons();
    } catch (error) {
      console.error('Error deleting coupon:', error);
      showSnackbar(t('coupon.deleteError') || 'Failed to delete coupon');
    } finally {
      setOpenDeleteDialog(false);
      setSelectedCoupon(null);
    }
  };

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    showSnackbar(t('coupon.copied') || 'Code copied to clipboard');
  };

  const showSnackbar = (message) => {
    setSnackbarMessage(message);
    setOpenSnackbar(true);
    setTimeout(() => setOpenSnackbar(false), 3000);
  };

  const handleFormSubmit = () => {
    setOpenForm(false);
    fetchCoupons();
    showSnackbar(
      isEdit 
        ? t('coupon.updateSuccess') || 'Coupon updated successfully'
        : t('coupon.createSuccess') || 'Coupon created successfully'
    );
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusColor = (isActive, expiryDate) => {
    const now = new Date();
    const expiry = new Date(expiryDate);
    
    if (!isActive) return "danger";
    if (expiry < now) return "warning";
    return "success";
  };

  const getStatusText = (isActive, expiryDate) => {
    const now = new Date();
    const expiry = new Date(expiryDate);
    
    if (!isActive) return t('coupon.status.inactive') || 'Inactive';
    if (expiry < now) return t('coupon.status.expired') || 'Expired';
    return t('coupon.status.active') || 'Active';
  };

  if (loading) {
    return (
      <div className="loading-container">
        <Grid
          color="#034f75"
          visible={true}
          height="80"
          width="80"
          ariaLabel="grid-loading"
          radius="12.5"
          wrapperStyle={{}}
          wrapperClass="grid-wrapper"
        />
      </div>
    );
  }

  return (
    <div className="coupon-page">
      <div className="page-header">
        <h2 className="page-title">{t('coupon.manageCoupons') || 'Manage Coupons'}</h2>
        <div className="header-actions">
          <Button
            variant="solid"
            color="primary"
            startDecorator={<Add />}
            onClick={handleCreate}
          >
            {t('coupon.createNew') || 'Create New Coupon'}
          </Button>
        </div>
      </div>

      <div className="coupon-content">
        {coupons.length === 0 ? (
          <div className="no-data">
            <h3>{t('coupon.noCoupons') || 'No coupons available'}</h3>
          </div>
        ) : (
          <div className="table-container">
            <Table variant="outlined" sx={{ mt: 2 }}>
              <thead>
                <tr>
                  <th>{t('coupon.code') || 'Code'}</th>
                  <th>{t('coupon.discount') || 'Discount'}</th>
                  <th>{t('coupon.type') || 'Type'}</th>
                  <th>{t('coupon.expiryDate') || 'Expiry Date'}</th>
                  <th>{t('coupon.usage') || 'Usage'}</th>
                  <th>{t('coupon.status.title') || 'Status'}</th>
                  <th>{t('actions') || 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((coupon) => (
                  <tr key={coupon.id}>
                    <td>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {coupon.code}
                        <Button
                          size="sm"
                          variant="plain"
                          onClick={() => handleCopyCode(coupon.code)}
                          title={t('coupon.copyCode') || 'Copy code'}
                        >
                          <ContentCopy fontSize="small" />
                        </Button>
                      </Box>
                    </td>
                    <td>
                      {coupon.discountValue}
                      {coupon.isPercentage ? '%' : ''}
                    </td>
                    <td>
                      {coupon.isPercentage 
                        ? t('coupon.typePercentage') || 'Percentage'
                        : t('coupon.typeFixed') || 'Fixed Amount'}
                    </td>
                    <td>{formatDate(coupon.expiryDate)}</td>
                    <td>
                      {coupon.usedCount} / {coupon.usageLimit === 0 ? '∞' : coupon.usageLimit}
                    </td>
                    <td>
                      <Chip
                        color={getStatusColor(coupon.isActive, coupon.expiryDate)}
                        size="sm"
                      >
                        {getStatusText(coupon.isActive, coupon.expiryDate)}
                      </Chip>
                    </td>
                    <td>
                      <Box sx={{ display: 'flex', gap: 1, flexDirection:'column' }}>
                        <Button
                          size="sm"
                          variant="soft"
                          color="primary"
                          startDecorator={<Edit />}
                          onClick={() => handleEdit(coupon)}
                        >
                          {t('edit') || 'Edit'}
                        </Button>
                        <Button
                          size="sm"
                          variant="soft"
                          color="danger"
                          startDecorator={<Delete />}
                          onClick={() => handleDeleteClick(coupon)}
                        >
                          {t('delete') || 'Delete'}
                        </Button>
                      </Box>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </div>

      {/* نموذج إنشاء/تعديل الكوبون */}
      <CouponForm
        open={openForm}
        onClose={() => setOpenForm(false)}
        onSubmit={handleFormSubmit}
        coupon={selectedCoupon}
        isEdit={isEdit}
        API_BASE_URL={API_BASE_URL}
        getToken={getToken}
      />

      {/* حذف تأكيد */}
      <Modal open={openDeleteDialog} onClose={() => setOpenDeleteDialog(false)}>
        <ModalDialog>
          <Typography level="h5" component="h2" mb={2}>
            {t('coupon.deleteConfirm') || 'Delete Coupon'}
          </Typography>
          <Typography mb={2}>
            {t('coupon.deleteMessage') || 'Are you sure you want to delete coupon'} <strong>{selectedCoupon?.code}</strong>?
          </Typography>
          <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
            <Button variant="outlined" onClick={() => setOpenDeleteDialog(false)}>
              {t('cancel') || 'Cancel'}
            </Button>
            <Button color="danger" onClick={handleDeleteConfirm}>
              {t('delete') || 'Delete'}
            </Button>
          </Box>
        </ModalDialog>
      </Modal>

      {/* رسالة تنبيه */}
      {openSnackbar && (
        <Alert 
          color="success" 
          variant="soft" 
          sx={{ 
            position: 'fixed', 
            bottom: 20, 
            right: 20,
            zIndex: 9999 
          }}
        >
          {snackbarMessage}
        </Alert>
      )}
    </div>
  );
};

// CSS styles بنفس نمط OrderPage مع تعديلات للكوبونات
const styles = `
.coupon-page {
  background: #fff;
  flex: 1;
  color: #000;
  padding: 20px;
  min-height: 100vh;
}

.loading-container {
  background: #fff;
  flex: 1;
  padding: 20px;
  display: flex;
  justify-content: center;
  height: 70vh;
  align-items: center;
}

.no-data {
  background: #fff;
  flex: 1;
  padding: 40px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 70vh;
  text-align: center;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  flex-wrap: wrap;
  gap: 15px;
}

.page-title {
  margin: 0;
  color: #333;
  font-size: 1.8rem;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.coupon-content {
  margin-left: 0;
}

.table-container {
  width: 100%;
  overflow-x: auto;
  margin-top: 20px;
}

.table-container table {
  width: 100%;
  min-width: 800px;
}

.coupon-content table th {
  background-color: #f5f5f5;
  font-weight: 600;
  padding: 12px 16px;
  text-align: left;
}

.coupon-content table td {
  padding: 12px 16px;
  border-bottom: 1px solid #e0e0e0;
}

/* Responsive Design */
@media (max-width: 768px) {
  .coupon-page {
    padding: 15px;
  }
  
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .header-actions {
    width: 100%;
    justify-content: flex-start;
  }
  
  .page-title {
    font-size: 1.5rem;
  }
  
  .table-container {
    margin-left: -15px;
    margin-right: -15px;
    width: calc(100% + 30px);
  }
  
  .table-container table {
    min-width: 600px;
  }
  
  .coupon-content table th,
  .coupon-content table td {
    padding: 8px 12px;
    font-size: 0.9rem;
  }
}

@media (max-width: 480px) {
  .coupon-page {
    padding: 10px;
  }
  
  .page-title {
    font-size: 1.3rem;
  }
  
  .header-actions {
    flex-direction: column;
    width: 100%;
  }
  
  .header-actions button {
    width: 100%;
  }
  
  .table-container {
    margin-left: -10px;
    margin-right: -10px;
    width: calc(100% + 20px);
  }
  
  .coupon-content table th,
  .coupon-content table td {
    padding: 6px 8px;
    font-size: 0.85rem;
  }
  
  .coupon-content table td .MuiBox-root {
    flex-direction: column;
    gap: 5px;
    align-items: flex-start;
  }
  
  .coupon-content table td .MuiButton-root {
    padding: 4px 8px;
    min-height: auto;
  }
}
`;

// Add styles to document head
const styleSheet = document.createElement("style");
styleSheet.innerText = styles;
document.head.appendChild(styleSheet);

export default CouponList;