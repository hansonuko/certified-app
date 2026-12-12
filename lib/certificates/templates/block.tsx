import React from 'react';
import { Document, Page, View, Text } from '@react-pdf/renderer';
import '../fonts';
import { SERIF, SANS } from '../fonts';
import { GoldSeal } from '../GoldSeal';
import { VerificationQr } from '../VerificationQr';
import { Signature } from '../Signature';
import { IssuerLogo } from '../IssuerLogo';
import { readableTextColor, readableMutedTextColor } from '../contrast';
import { PAGE_WIDTH, PAGE_HEIGHT, TemplateProps } from '../types';

const meta = (d: TemplateProps['data']) => [d.durationLabel, d.dateRangeLabel, d.distinction].filter(Boolean).join('   ·   ');

// "Block" (T03) — solid brand-color panel occupies the right third, content in the open two-thirds.
export function BlockCertificate({ brand, data }: TemplateProps) {
  const panelText = readableTextColor(brand.primaryColor);
  const panelMutedText = readableMutedTextColor(brand.primaryColor);
  return (
    <Document>
      <Page size={{ width: PAGE_WIDTH, height: PAGE_HEIGHT }} style={{ fontFamily: SANS }}>
        <View style={{ position: 'absolute', right: 0, top: 0, width: 380, height: PAGE_HEIGHT, backgroundColor: brand.primaryColor, padding: 48, paddingTop: 64 }}>
          {brand.logoUrl ? (
            <IssuerLogo logoUrl={brand.logoUrl} size={40} />
          ) : (
            <View style={{ width: 40, height: 40, backgroundColor: panelText, opacity: 0.9 }} />
          )}
          <Text style={{ color: panelText, fontWeight: 700, fontSize: 23, marginTop: 20 }}>{brand.issuerName}</Text>
          {brand.issuerTagline ? <Text style={{ color: panelMutedText, fontSize: 12, marginTop: 8, lineHeight: 1.6 }}>{brand.issuerTagline}</Text> : null}
          <View style={{ marginTop: 56, borderTopWidth: 1, borderTopColor: panelText === '#FFFFFF' ? 'rgba(255,255,255,0.25)' : 'rgba(15,23,42,0.2)', borderTopStyle: 'solid', paddingTop: 20 }}>
            <Signature signatureImageUrl={brand.signatureImageUrl} signatoryName={brand.signatoryName} color={panelText} fontSize={17} />
            <Text style={{ fontSize: 10, color: panelMutedText, marginTop: 4 }}>{brand.signatoryTitle}</Text>
          </View>
        </View>
        <Text style={{ position: 'absolute', left: 72, top: 96, color: '#0F2340', fontSize: 19, fontWeight: 700 }}>CERTIFICATE OF COMPLETION</Text>
        <Text style={{ position: 'absolute', left: 72, top: 200, width: 700, fontFamily: SERIF, fontWeight: 700, fontSize: 52, color: '#0F172A' }}>{data.traineeName}</Text>
        <View style={{ position: 'absolute', left: 72, top: 290, width: 230, height: 3, backgroundColor: brand.primaryColor }} />
        <Text style={{ position: 'absolute', left: 72, top: 326, color: '#374151', fontSize: 15 }}>has successfully completed the training program</Text>
        <Text style={{ position: 'absolute', left: 72, top: 364, width: 700, fontFamily: SERIF, fontWeight: 700, fontSize: 26, color: '#0F172A' }}>{data.programTitle}</Text>
        <Text style={{ position: 'absolute', left: 72, top: 410, color: '#6B7280', fontSize: 12 }}>{meta(data)}</Text>
        <View style={{ position: 'absolute', left: 72, bottom: 56 }}>
          <VerificationQr dataUrl={data.qrDataUrl} publicId={data.publicId} />
        </View>
        <View style={{ position: 'absolute', right: 436, bottom: 52 }}>
          <GoldSeal size={112} />
        </View>
      </Page>
    </Document>
  );
}
