// DeliverySettings.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Box, Typography, Button, Alert,
  Card, CardContent,
  Modal, ModalDialog, Table,
  Input,
  FormControl,
  FormLabel,
  FormHelperText
} from '@mui/joy';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';
import { Grid } from "react-loader-spinner";

const DeliverySettings = () => {
  const { t } = useTranslation();
  
  // States
  const [settings, setSettings] = useState({
    deliveryFee: 0,
    freeDeliveryThreshold: 0
  });
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [currentSettings, setCurrentSettings] = useState(null);
  const [openConfirmModal, setOpenConfirmModal] = useState(false);
  const [actionType, setActionType] = useState(''); // 'create' or 'update'
  
  // API Base URL
  const API_BASE_URL = 'https://tharaa.premiumasp.net';

  // دالة لجلب التوكن - نفس الطريقة المستخدمة في الكوبونات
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

  // Headers مع التوكن
  const getHeaders = () => {
    const token = getToken();
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };
  };

  // Fetch current delivery settings
  const fetchCurrentSettings = async () => {
    try {
      setFetching(true);
      const response = await axios.get(
        `${API_BASE_URL}/api/admin/delivery-settings/current`,
        { headers: getHeaders() }
      );
      
      if (response.data) {
        setCurrentSettings(response.data);
        setSettings({
          deliveryFee: response.data.deliveryFee || 0,
          freeDeliveryThreshold: response.data.freeDeliveryThreshold || 0
        });
      }
    } catch (err) {
      console.error('Error fetching delivery settings:', err);
      if (err.response?.status === 401) {
        toast.error(t('delivery.unauthorized') || 'Unauthorized - Please login');
      } else if (err.response?.status === 404) {
        // No settings found - this is okay
        setCurrentSettings(null);
      } else {
        toast.error(t('delivery.fetchError') || 'Failed to fetch delivery settings');
      }
    } finally {
      setFetching(false);
    }
  };

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    const numValue = parseFloat(value);
    setSettings(prev => ({
      ...prev,
      [name]: isNaN(numValue) ? 0 : numValue
    }));
  };

  // Open confirmation modal
  const handleActionConfirm = (type) => {
    // Validation
    if (settings.deliveryFee < 0 || settings.freeDeliveryThreshold < 0) {
      toast.error(t('delivery.validationError') || 'Values must be ≥ 0');
      return;
    }

    if (settings.freeDeliveryThreshold > 0 && settings.deliveryFee > settings.freeDeliveryThreshold) {
      toast.error(t('delivery.feeGreaterError') || 'Delivery fee cannot be greater than free delivery threshold');
      return;
    }

    setActionType(type);
    setOpenConfirmModal(true);
  };

  // Execute action after confirmation
  const handleConfirmAction = async () => {
    try {
      setLoading(true);
      setOpenConfirmModal(false);

      let response;
      if (actionType === 'create') {
        response = await axios.post(
          `${API_BASE_URL}/api/admin/delivery-settings`,
          settings,
          { headers: getHeaders() }
        );
        toast.success(t('delivery.createSuccess') || 'Delivery settings created successfully');
      } else {
        response = await axios.put(
          `${API_BASE_URL}/api/admin/delivery-settings`,
          settings,
          { headers: getHeaders() }
        );
        toast.success(t('delivery.updateSuccess') || 'Delivery settings updated successfully');
      }

      setCurrentSettings(response.data);
      fetchCurrentSettings(); // Refresh data
    } catch (err) {
      console.error(`Error ${actionType === 'create' ? 'creating' : 'updating'} delivery settings:`, err);
      
      if (err.response?.status === 401) {
        toast.error(t('delivery.unauthorized') || 'Unauthorized - Please login');
      } else if (err.response?.status === 409) {
        toast.error(t('delivery.alreadyExists') || 'Settings already exist. Use update instead.');
      } else {
        toast.error(err.response?.data?.message || 
          t('delivery.actionError') || `Failed to ${actionType === 'create' ? 'create' : 'update'} settings`);
      }
    } finally {
      setLoading(false);
      setActionType('');
    }
  };

  // Reset form
  const handleReset = () => {
    if (currentSettings) {
      setSettings({
        deliveryFee: currentSettings.deliveryFee || 0,
        freeDeliveryThreshold: currentSettings.freeDeliveryThreshold || 0
      });
    } else {
      setSettings({
        deliveryFee: 0,
        freeDeliveryThreshold: 0
      });
    }
    toast.info(t('delivery.resetSuccess') || 'Form reset to original values');
  };

  // Fetch data on component mount
  useEffect(() => {
    fetchCurrentSettings();
  }, []);

  if (fetching) {
    return (
      <div className="loading-container">
        <Grid
          visible={true}
          height="80"
          width="80"
          color="#0d6efd"
          ariaLabel="grid-loading"
          radius="12.5"
          wrapperStyle={{}}
          wrapperClass="grid-wrapper"
        />
        <Typography sx={{ mt: 2 }}>{t('delivery.loading') || 'Loading delivery settings...'}</Typography>
      </div>
    );
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="delivery-page">
      <div className="page-header">
        <h2 className="page-title">{t('delivery.title') || 'Delivery Settings'}</h2>
      </div>

      <div className="delivery-content">
        {/* Display Current Settings */}
        {currentSettings ? (
          <Card variant="outlined" sx={{ mb: 3 }}>
            <CardContent>
              <Typography level="h4" sx={{ mb: 2, color: 'primary.600' }}>
                {t('delivery.currentSettings') || 'Current Settings'}
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2, mb: 2 }}>
                <Card variant="soft" sx={{ flex: 1, bgcolor: 'neutral.50' }}>
                  <CardContent>
                    <Typography level="body-sm" sx={{ color: 'neutral.600', mb: 1 }}>
                      {t('delivery.deliveryFee') || 'Delivery Fee'}
                    </Typography>
                    <Typography level="h5" sx={{ color: 'primary.700' }}>
                      {currentSettings.deliveryFee} {t('delivery.currency') || 'EGP'}
                    </Typography>
                  </CardContent>
                </Card>
                
                <Card variant="soft" sx={{ flex: 1, bgcolor: 'neutral.50' }}>
                  <CardContent>
                    <Typography level="body-sm" sx={{ color: 'neutral.600', mb: 1 }}>
                      {t('delivery.freeDeliveryThreshold') || 'Free Delivery Threshold'}
                    </Typography>
                    <Typography level="h5" sx={{ color: 'success.700' }}>
                      {currentSettings.freeDeliveryThreshold} {t('delivery.currency') || 'EGP'}
                    </Typography>
                  </CardContent>
                </Card>
              </Box>

              <Typography level="body-sm" sx={{ color: 'neutral.500' }}>
                {t('delivery.lastUpdated') || 'Last updated'}: {formatDate(currentSettings.updatedAt)}
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <Alert color="info" variant="soft" sx={{ mb: 3 }}>
            <Typography>{t('delivery.noSettings') || 'No delivery settings found. Create new settings.'}</Typography>
          </Alert>
        )}

        {/* Edit Form */}
        <Card variant="outlined">
          <CardContent>
            <Typography level="h4" sx={{ mb: 3, color: 'primary.600' }}>
              {currentSettings 
                ? t('delivery.editSettings') || 'Edit Delivery Settings'
                : t('delivery.createSettings') || 'Create Delivery Settings'
              }
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3, mb: 3 }}>
              <FormControl>
                <FormLabel>{t('delivery.deliveryFee') || 'Delivery Fee'}</FormLabel>
                <Input
                  fullWidth
                  name="deliveryFee"
                  type="number"
                  value={settings.deliveryFee}
                  onChange={handleChange}
                  slotProps={{
                    input: {
                      min: 0,
                      step: 1
                    }
                  }}
                  placeholder="Enter delivery fee"
                />
                <FormHelperText>
                  {t('delivery.deliveryFeeHelp') || 'Delivery fee amount (≥ 0)'}
                </FormHelperText>
              </FormControl>

              <FormControl>
                <FormLabel>{t('delivery.freeDeliveryThreshold') || 'Free Delivery Threshold'}</FormLabel>
                <Input
                  fullWidth
                  name="freeDeliveryThreshold"
                  type="number"
                  value={settings.freeDeliveryThreshold}
                  onChange={handleChange}
                  slotProps={{
                    input: {
                      min: 0,
                      step: 1
                    }
                  }}
                  placeholder="Enter free delivery threshold"
                />
                <FormHelperText>
                  {t('delivery.thresholdHelp') || 'Minimum order amount for free delivery (≥ 0)'}
                </FormHelperText>
              </FormControl>
            </Box>

            {/* Action Buttons */}
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              {currentSettings ? (
                <>
                  <Button
                    variant="solid"
                    color="primary"
                    onClick={() => handleActionConfirm('update')}
                    disabled={loading}
                    loading={loading && actionType === 'update'}
                  >
                    {t('delivery.updateButton') || 'Update Settings'}
                  </Button>
                  <Button
                    variant="outlined"
                    color="neutral"
                    onClick={() => handleActionConfirm('create')}
                    disabled={loading}
                  >
                    {t('delivery.createNewButton') || 'Create as New'}
                  </Button>
                </>
              ) : (
                <Button
                  variant="solid"
                  color="primary"
                  onClick={() => handleActionConfirm('create')}
                  disabled={loading}
                  loading={loading}
                >
                  {t('delivery.createButton') || 'Create Settings'}
                </Button>
              )}
              
              <Button
                variant="plain"
                color="neutral"
                onClick={handleReset}
                disabled={loading}
              >
                {t('delivery.resetButton') || 'Reset'}
              </Button>
            </Box>

            {/* Info Box */}
            <Alert color="neutral" variant="soft" sx={{ mt: 3 }}>
              <Typography level="body-sm">
                <strong>{t('delivery.info') || 'Information'}:</strong>
                <br />
                • {t('delivery.info1') || 'Delivery Fee: The amount customer pays for delivery'}
                <br />
                • {t('delivery.info2') || 'Free Delivery Threshold: If order total exceeds this amount, delivery is free'}
                <br />
                • {t('delivery.info3') || 'Use UPDATE to modify existing settings'}
                <br />
                • {t('delivery.info4') || 'Use CREATE to make new settings (will replace existing)'}
              </Typography>
            </Alert>
          </CardContent>
        </Card>
      </div>

      {/* Confirmation Modal */}
      <Modal open={openConfirmModal} onClose={() => setOpenConfirmModal(false)}>
        <ModalDialog>
          <Typography level="h5" component="h2" mb={2}>
            {actionType === 'create' 
              ? t('delivery.confirmCreate') || 'Create Delivery Settings'
              : t('delivery.confirmUpdate') || 'Update Delivery Settings'
            }
          </Typography>
          
          <Typography mb={2}>
            {actionType === 'create'
              ? t('delivery.confirmCreateMessage') || 'Are you sure you want to create new delivery settings?'
              : t('delivery.confirmUpdateMessage') || 'Are you sure you want to update delivery settings?'
            }
          </Typography>

          <Table sx={{ mb: 2 }}>
            <tbody>
              <tr>
                <td><strong>{t('delivery.deliveryFee') || 'Delivery Fee'}:</strong></td>
                <td>{settings.deliveryFee} {t('delivery.currency') || 'EGP'}</td>
              </tr>
              <tr>
                <td><strong>{t('delivery.freeDeliveryThreshold') || 'Free Delivery Threshold'}:</strong></td>
                <td>{settings.freeDeliveryThreshold} {t('delivery.currency') || 'EGP'}</td>
              </tr>
            </tbody>
          </Table>

          <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
            <Button variant="outlined" onClick={() => setOpenConfirmModal(false)}>
              {t('delivery.cancel') || 'Cancel'}
            </Button>
            <Button 
              color="primary" 
              onClick={handleConfirmAction}
              loading={loading}
            >
              {actionType === 'create' 
                ? t('delivery.confirmCreateButton') || 'Create'
                : t('delivery.confirmUpdateButton') || 'Update'
              }
            </Button>
          </Box>
        </ModalDialog>
      </Modal>

      {/* إضافة الـ CSS inline */}
      <style>{`
        .delivery-page {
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
          font-weight: 600;
        }

        .delivery-content {
          margin-left: 0;
        }

        @media (max-width: 768px) {
          .delivery-page {
            padding: 15px;
          }
          
          .page-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 15px;
          }
          
          .page-title {
            font-size: 1.5rem;
          }
        }

        @media (max-width: 480px) {
          .delivery-page {
            padding: 10px;
          }
          
          .page-title {
            font-size: 1.3rem;
          }
        }
      `}</style>
    </div>
  );
};

export default DeliverySettings;