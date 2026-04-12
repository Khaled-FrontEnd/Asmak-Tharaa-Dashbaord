// src/components/Coupon/CouponForm.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Modal,
  ModalDialog,
  Typography,
  FormControl,
  FormLabel,
  Input,
  Box,
  Button,
  Select,
  Option,
  Switch,
  Alert
} from "@mui/joy";
import { useTranslation } from "react-i18next";

const CouponForm = ({ 
  open, 
  onClose, 
  onSubmit, 
  coupon, 
  isEdit, 
  API_BASE_URL,
  getToken
}) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    code: '',
    discountValue: 0,
    isPercentage: true,
    expiryDate: '',
    isActive: true,
    usageLimit: 0
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (coupon && isEdit) {
      const formatDateForInput = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toISOString().slice(0, 16);
      };
      
      setFormData({
        code: coupon.code || '',
        discountValue: coupon.discountValue || 0,
        isPercentage: coupon.isPercentage !== undefined ? coupon.isPercentage : true,
        expiryDate: formatDateForInput(coupon.expiryDate),
        isActive: coupon.isActive !== undefined ? coupon.isActive : true,
        usageLimit: coupon.usageLimit || 0
      });
    } else {
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      setFormData({
        code: '',
        discountValue: 0,
        isPercentage: true,
        expiryDate: nextWeek.toISOString().slice(0, 16),
        isActive: true,
        usageLimit: 0
      });
    }
  }, [coupon, isEdit]);

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.code.trim() && !isEdit) {
      newErrors.code = t('coupon.errors.codeRequired') || 'Code is required';
    }
    
    if (formData.discountValue <= 0) {
      newErrors.discountValue = t('coupon.errors.discountPositive') || 'Discount must be positive';
    }
    
    if (formData.isPercentage && formData.discountValue > 100) {
      newErrors.discountValue = t('coupon.errors.percentageLimit') || 'Percentage cannot exceed 100%';
    }
    
    if (formData.usageLimit < 0) {
      newErrors.usageLimit = t('coupon.errors.usagePositive') || 'Usage limit cannot be negative';
    }
    
    if (!formData.expiryDate) {
      newErrors.expiryDate = t('coupon.errors.futureDate') || 'Expiry date is required';
    } else {
      const expiryDate = new Date(formData.expiryDate);
      const now = new Date();
      if (expiryDate <= now) {
        newErrors.expiryDate = t('coupon.errors.futureDate') || 'Expiry date must be in the future';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'discountValue' || name === 'usageLimit' ? parseFloat(value) || 0 : value
    }));
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    
    setLoading(true);
    try {
      const token = getToken();
      const payload = {
        ...formData,
        discountValue: Number(formData.discountValue),
        usageLimit: Number(formData.usageLimit),
        expiryDate: new Date(formData.expiryDate).toISOString()
      };

      if (isEdit) {
        await axios.put(
          `${API_BASE_URL}/Coupon/update/${coupon.id}`,
          payload,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );
      } else {
        await axios.post(
          `${API_BASE_URL}/Coupon/create`,
          payload,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );
      }
      
      onSubmit();
      onClose();
    } catch (error) {
      console.error('Error saving coupon:', error);
      const errorMessage = error.response?.data?.message || t('coupon.errors.saveError') || 'Failed to save coupon';
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const getMinDateTime = () => {
    const now = new Date();
    return now.toISOString().slice(0, 16);
  };

  return (
    <Modal open={open} onClose={onClose}>
      <ModalDialog size="md" sx={{ maxWidth: 500, width: '90%' }}>
        <Typography level="h5" component="h2" mb={2}>
          {isEdit ? t('coupon.editCoupon') : t('coupon.createCoupon')}
        </Typography>

        {!isEdit && (
          <FormControl error={!!errors.code} sx={{ mb: 2 }}>
            <FormLabel>{t('coupon.code') || 'Code'}</FormLabel>
            <Input
              name="code"
              value={formData.code}
              onChange={handleChange}
              placeholder="DISCOUNT20"
              disabled={isEdit}
            />
            {errors.code && <Typography color="danger" level="body-sm">{errors.code}</Typography>}
          </FormControl>
        )}
        
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, mb: 2 }}>
          <FormControl error={!!errors.discountValue} sx={{ flex: 1 }}>
            <FormLabel>{t('coupon.discountValue') || 'Discount Value'}</FormLabel>
            <Input
              name="discountValue"
              type="number"
              value={formData.discountValue}
              onChange={handleChange}
              endDecorator={formData.isPercentage ? '%' : ''}
              slotProps={{
                input: {
                  min: 0,
                  max: formData.isPercentage ? 100 : undefined,
                  step: 0.01
                }
              }}
            />
            {errors.discountValue && <Typography color="danger" level="body-sm">{errors.discountValue}</Typography>}
          </FormControl>
          
          <FormControl sx={{ flex: 1 }}>
            <FormLabel>{t('coupon.discountType') || 'Discount Type'}</FormLabel>
            <Select
              value={formData.isPercentage}
              onChange={(e, newValue) => setFormData(prev => ({
                ...prev,
                isPercentage: newValue
              }))}
            >
              <Option value={true}>{t('coupon.typePercentage') || 'Percentage'}</Option>
              <Option value={false}>{t('coupon.typeFixed') || 'Fixed Amount'}</Option>
            </Select>
          </FormControl>
        </Box>
        
        <FormControl error={!!errors.expiryDate} sx={{ mb: 2 }}>
          <FormLabel>{t('coupon.expiryDate') || 'Expiry Date'}</FormLabel>
          <Input
            name="expiryDate"
            type="datetime-local"
            value={formData.expiryDate}
            onChange={handleChange}
            slotProps={{
              input: {
                min: getMinDateTime()
              }
            }}
          />
          {errors.expiryDate && <Typography color="danger" level="body-sm">{errors.expiryDate}</Typography>}
        </FormControl>
        
        <FormControl error={!!errors.usageLimit} sx={{ mb: 2 }}>
          <FormLabel>{t('coupon.usageLimit') || 'Usage Limit'}</FormLabel>
          <Input
            name="usageLimit"
            type="number"
            value={formData.usageLimit}
            onChange={handleChange}
            slotProps={{
              input: {
                min: 0,
                step: 1
              }
            }}
          />
          {errors.usageLimit ? (
            <Typography color="danger" level="body-sm">{errors.usageLimit}</Typography>
          ) : (
            <Typography level="body-sm" color="neutral">
              {t('coupon.usageLimitHint') || '0 = unlimited usage'}
            </Typography>
          )}
        </FormControl>
        
        <FormControl sx={{ mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <FormLabel>{t('coupon.isActive') || 'Active'}</FormLabel>
            <Switch
              checked={formData.isActive}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                isActive: e.target.checked
              }))}
            />
          </Box>
        </FormControl>

        {errors.submit && (
          <Alert color="danger" variant="soft" sx={{ mb: 2 }}>
            {errors.submit}
          </Alert>
        )}

        <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
          <Button 
            variant="outlined" 
            onClick={onClose} 
            disabled={loading}
          >
            {t('cancel') || 'Cancel'}
          </Button>
          <Button 
            onClick={handleSubmit} 
            loading={loading}
            loadingPosition="start"
          >
            {isEdit ? t('update') : t('create')}
          </Button>
        </Box>
      </ModalDialog>
    </Modal>
  );
};

export default CouponForm;