import React from 'react';
export const BILL_DEFAULTS = { receiptTitle: '', receiptTaxNumber: '', receiptWebsite: '', receiptAlignment: 'center', receiptPaperWidth: 80, receiptFontSize: 12, receiptHeader: '', receiptFooter: 'Thank you for your order!', receiptShowLogo: true, receiptShowEmail: true, receiptShowAddress: true, receiptShowPhone: true, receiptShowCustomer: true, receiptShowPayment: true };
export const billSettings = settings => Object.fromEntries(Object.entries(BILL_DEFAULTS).map(([key, fallback]) => [key, settings?.[key] ?? fallback]));
export default function ReceiptBranding({ settings = {}, logo = settings.logo }) {
  const bill = billSettings(settings);
  const text = { margin: '3px 0', fontSize: `${bill.receiptFontSize}px`, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: '#222' };
  return <header style={{ textAlign: bill.receiptAlignment, color: '#111', lineHeight: 1.4 }}>
    {bill.receiptShowLogo && logo && <img src={logo} alt="Restaurant logo" style={{ maxWidth: '180px', maxHeight: '80px', objectFit: 'contain' }} />}
    <h3 style={{ ...text, fontSize: '20px', fontWeight: 700 }}>{settings.name}</h3>
    {bill.receiptTitle && <p style={{ ...text, fontWeight: 700 }}>{bill.receiptTitle}</p>}
    {bill.receiptShowAddress && settings.address && <p style={text}>{settings.address}</p>}
    {bill.receiptShowPhone && settings.phone && <p style={text}>{settings.phone}</p>}
    {bill.receiptShowEmail && settings.email && <p style={text}>{settings.email}</p>}
    {bill.receiptTaxNumber && <p style={text}>Tax registration: {bill.receiptTaxNumber}</p>}
    {bill.receiptWebsite && <p style={text}>{bill.receiptWebsite}</p>}
    {bill.receiptHeader && <p style={{ ...text, marginTop: '8px' }}>{bill.receiptHeader}</p>}
  </header>;
}
