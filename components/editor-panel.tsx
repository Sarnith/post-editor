'use client'

import { useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import Image from 'next/image'
import { Upload, X } from 'lucide-react'
import type { LogoAsset, TemplateData, TemplateType } from '@/lib/editor-types'

interface EditorPanelProps {
  templateType: string
  data: TemplateData
  onDataChange: (data: TemplateData) => void
}

const themePresets: Record<TemplateData['themePreset'], Partial<TemplateData>> = {
  'automation-mint': {
    themePreset: 'automation-mint',
    gradient: 'mint',
    customGradient: undefined,
    appNameColor: '#0A2342',
    taglineColor: '#3F5876',
    supportingTextColor: '#5A6F89',
    ctaTextColor: '#109989',
    badgeText: 'App',
    showPlacementGrid: false,
  },
  'enterprise-blueprint': {
    themePreset: 'enterprise-blueprint',
    gradient: 'mint',
    customGradient: {
      id: 'theme-enterprise-blueprint',
      type: 'linear',
      angle: 130,
      stops: [
        { id: '0', color: '#EDF2FA', position: 0 },
        { id: '1', color: '#DCE9F8', position: 100 },
      ],
    },
    appNameColor: '#0F2342',
    taglineColor: '#4B6282',
    supportingTextColor: '#60789A',
    ctaTextColor: '#1E73E8',
    badgeText: 'Integration',
    showPlacementGrid: false,
  },
  'data-flow-dark': {
    themePreset: 'data-flow-dark',
    gradient: 'dark',
    customGradient: {
      id: 'theme-data-flow-dark',
      type: 'linear',
      angle: 140,
      stops: [
        { id: '0', color: '#0B1220', position: 0 },
        { id: '1', color: '#111C31', position: 100 },
      ],
    },
    appNameColor: '#F2F7FF',
    taglineColor: '#B5C4DA',
    supportingTextColor: '#9AB0CC',
    ctaTextColor: '#2FD4B8',
    badgeText: 'Automation',
    showPlacementGrid: false,
  },
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (event) => resolve(String(event.target?.result || ''))
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

export function EditorPanel({ templateType, data, onDataChange }: EditorPanelProps) {
  const [imagePreview, setImagePreview] = useState<string>(data.appLogo)
  const [multiAppLogos, setMultiAppLogos] = useState<LogoAsset[]>(data.appLogos || [])

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const result = await readFileAsDataUrl(file)
    setImagePreview(result)
    const next =
      templateType === 'single-app'
        ? { ...data, appLogo: result, appLogoSize: data.singleKonnectifyIconSize }
        : { ...data, appLogo: result }
    onDataChange(next)
  }

  const handleRemoveImage = () => {
    setImagePreview('')
    onDataChange({ ...data, appLogo: '' })
  }

  const handleMultiAppUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files?.length) return

    const remainingSlots = Math.max(0, 5 - multiAppLogos.length)
    const selectedFiles = Array.from(files).slice(0, remainingSlots)
    const uploadedUrls = await Promise.all(selectedFiles.map(readFileAsDataUrl))

    const uploadedLogos = uploadedUrls.map((url, index) => ({
      id: `${Date.now()}-${index}`,
      url,
      size: data.multiKonnectifyIconSize,
    }))

    const updated = [...multiAppLogos, ...uploadedLogos]
    setMultiAppLogos(updated)
    onDataChange({ ...data, appLogos: updated })
  }

  const handleRemoveMultiAppLogo = (id: string) => {
    const updated = multiAppLogos.filter((logo) => logo.id !== id)
    setMultiAppLogos(updated)
    onDataChange({ ...data, appLogos: updated })
  }

  const handleThemeChange = (preset: TemplateData['themePreset']) => {
    const theme = themePresets[preset]
    onDataChange({ ...data, ...theme })
  }

  const typedTemplate = templateType as TemplateType
  const isSingleLogoTemplate = typedTemplate === 'single-app' || typedTemplate === 'single-tool' || typedTemplate === 'feature'
  const isMultiAppTemplate = typedTemplate === 'multi-app'

  return (
    <>
      <Card className="p-5 border-slate-200 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900 mb-5">Edit Content</h2>
        <div className="space-y-6">
          <div>
            <Label htmlFor="themePreset" className="text-slate-700 font-medium">
              Theme Preset
            </Label>
            <Select value={data.themePreset} onValueChange={(value: TemplateData['themePreset']) => handleThemeChange(value)}>
              <SelectTrigger id="themePreset" className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="automation-mint">Automation Mint (Default)</SelectItem>
                <SelectItem value="enterprise-blueprint">Enterprise Blueprint</SelectItem>
                <SelectItem value="data-flow-dark">Data Flow Dark</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isSingleLogoTemplate && (
            <div>
              <Label className="text-slate-700 font-medium mb-2 block">
                {typedTemplate === 'single-app' ? 'App Logo' : typedTemplate === 'single-tool' ? 'Tool Logo' : 'Feature Logo'}
              </Label>
              <div className="space-y-3">
                <div>
                  <label className="flex items-center justify-center w-full px-4 py-8 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-slate-400 transition">
                    <div className="flex flex-col items-center">
                      <Upload className="w-5 h-5 text-slate-400 mb-2" />
                      <span className="text-sm text-slate-600">Upload or drag logo here</span>
                      <span className="text-xs text-slate-500 mt-1">PNG, JPG, or SVG</span>
                    </div>
                    <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                  </label>
                </div>
                {imagePreview && (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2">
                    <Image src={imagePreview} alt="Preview" width={80} height={80} className="w-20 h-20 rounded-lg object-contain" unoptimized />
                    <div className="space-y-2">
                      <p className="text-xs text-slate-600">Logo uploaded</p>
                      <Button size="sm" variant="destructive" onClick={handleRemoveImage}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {isMultiAppTemplate && (
            <div>
              <Label className="text-slate-700 font-medium mb-2 block">App Logos (Max 5)</Label>
              <label className="flex items-center justify-center w-full px-4 py-8 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-slate-400 transition">
                <div className="flex flex-col items-center">
                  <Upload className="w-5 h-5 text-slate-400 mb-2" />
                  <span className="text-sm text-slate-600">Upload multiple logos</span>
                  <span className="text-xs text-slate-500 mt-1">Drag or click to add (up to 5)</span>
                </div>
                <input type="file" className="hidden" accept="image/*" multiple onChange={handleMultiAppUpload} />
              </label>

              {multiAppLogos.length > 0 && (
                <div className="grid grid-cols-5 gap-3 mt-4">
                  {multiAppLogos.map((logo) => (
                    <div key={logo.id} className="relative group">
                      <Image src={logo.url} alt="App logo" width={80} height={80} className="w-full h-20 rounded-lg object-contain bg-slate-100 p-2" unoptimized />
                      <Button
                        size="sm"
                        variant="destructive"
                        className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition"
                        onClick={() => handleRemoveMultiAppLogo(logo.id)}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-xs text-slate-500 mt-2">{multiAppLogos.length}/5 logos uploaded</p>
            </div>
          )}

          <div>
            <Label htmlFor="appName" className="text-slate-700 font-medium">
              {typedTemplate === 'multi-app' ? 'Announcement Title' : 'App / Tool Name'}
            </Label>
            <Input
              id="appName"
              placeholder={typedTemplate === 'multi-app' ? 'e.g., Powerful Integrations' : 'e.g., Shopify, Slack, Zapier'}
              value={data.appName}
              onChange={(e) => onDataChange({ ...data, appName: e.target.value })}
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor="tagline" className="text-slate-700 font-medium">
              Tagline / Headline
            </Label>
            <Textarea
              id="tagline"
              placeholder="Create an engaging headline for your announcement"
              value={data.tagline}
              onChange={(e) => onDataChange({ ...data, tagline: e.target.value })}
              rows={3}
              className="mt-2"
            />
            <p className="text-xs text-slate-500 mt-1">{data.tagline.length} characters</p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <p className="text-xs text-amber-800">
              <strong>Tip:</strong> Click any canvas element to edit it. Drag to reposition and use corner handles to resize.
            </p>
          </div>
        </div>
      </Card>
    </>
  )
}
