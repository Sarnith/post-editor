'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, X } from 'lucide-react'
import type { CanvasElementId, TemplateData } from '@/lib/editor-types'

interface ElementInspectorProps {
  templateType: string
  element: string
  data: TemplateData
  onDataChange: (data: TemplateData) => void
  onClose: () => void
}

function TextStyleControls({
  color,
  family,
  weight,
  onColorChange,
  onFamilyChange,
  onWeightChange,
}: {
  color: string
  family: 'sans' | 'serif' | 'mono'
  weight: 400 | 500 | 600 | 700 | 800
  onColorChange: (v: string) => void
  onFamilyChange: (v: 'sans' | 'serif' | 'mono') => void
  onWeightChange: (v: 400 | 500 | 600 | 700 | 800) => void
}) {
  return (
    <div className="rounded-md border border-slate-200 p-3 space-y-3">
      <div className="text-xs font-medium text-slate-600">Typography & Color</div>
      <div>
        <Label className="text-xs text-slate-600">Text Color</Label>
        <div className="mt-1 flex items-center gap-2">
          <input
            type="color"
            value={color}
            onChange={(e) => onColorChange(e.target.value)}
            className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-white p-1"
          />
          <Input value={color} onChange={(e) => onColorChange(e.target.value)} className="h-8 text-sm" />
        </div>
      </div>
      <div>
        <Label className="text-xs text-slate-600">Font Family</Label>
        <Select value={family} onValueChange={(value: 'sans' | 'serif' | 'mono') => onFamilyChange(value)}>
          <SelectTrigger className="mt-1 h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="sans">Sans</SelectItem>
            <SelectItem value="serif">Serif</SelectItem>
            <SelectItem value="mono">Mono</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="text-xs text-slate-600">Font Weight</Label>
        <Select value={String(weight)} onValueChange={(value) => onWeightChange(Number(value) as 400 | 500 | 600 | 700 | 800)}>
          <SelectTrigger className="mt-1 h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="400">400</SelectItem>
            <SelectItem value="500">500</SelectItem>
            <SelectItem value="600">600</SelectItem>
            <SelectItem value="700">700</SelectItem>
            <SelectItem value="800">800</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step,
}: {
  label: string
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  step?: number
}) {
  return (
    <div>
      <Label className="text-xs text-slate-600">{label}</Label>
      <Input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const parsed = Number(e.target.value)
          if (!Number.isNaN(parsed)) onChange(parsed)
        }}
        className="mt-1 text-sm"
      />
    </div>
  )
}

function NudgePad({
  onNudge,
  step,
  onStepChange,
}: {
  onNudge: (dx: number, dy: number) => void
  step: number
  onStepChange: (step: number) => void
}) {
  return (
    <div className="rounded-md border border-slate-200 p-3">
      <div className="text-xs font-medium text-slate-600 mb-2">Direction Arrows</div>
      <div className="grid grid-cols-3 gap-2 max-w-[132px]">
        <div />
        <Button size="icon" variant="outline" className="h-9 w-9" onClick={() => onNudge(0, -step)}>
          <ArrowUp className="h-4 w-4" />
        </Button>
        <div />
        <Button size="icon" variant="outline" className="h-9 w-9" onClick={() => onNudge(-step, 0)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="h-9 w-9 rounded border border-slate-200 text-[10px] text-slate-500 flex items-center justify-center">Move</div>
        <Button size="icon" variant="outline" className="h-9 w-9" onClick={() => onNudge(step, 0)}>
          <ArrowRight className="h-4 w-4" />
        </Button>
        <div />
        <Button size="icon" variant="outline" className="h-9 w-9" onClick={() => onNudge(0, step)}>
          <ArrowDown className="h-4 w-4" />
        </Button>
        <div />
      </div>
      <div className="mt-3">
        <Label className="text-xs text-slate-600">Step (px)</Label>
        <Input
          type="number"
          value={step}
          min={1}
          max={100}
          onChange={(e) => {
            const next = Number(e.target.value)
            if (!Number.isNaN(next)) onStepChange(Math.max(1, Math.min(100, next)))
          }}
          className="mt-1 h-8 text-sm"
        />
      </div>
    </div>
  )
}

export function ElementInspector({ templateType, element, data, onDataChange, onClose }: ElementInspectorProps) {
  const selected = element as CanvasElementId
  const isMultiLogo = selected.startsWith('multi-logo-')
  const multiLogoIndex = isMultiLogo ? Number.parseInt(selected.replace('multi-logo-', ''), 10) : -1
  const selectedMultiLogo = isMultiLogo && data.appLogos[multiLogoIndex] ? data.appLogos[multiLogoIndex] : null

  const getElementLabel = () => {
    switch (selected) {
      case 'konnectify-logo':
        return 'Konnectify Logo'
      case 'konnectify-icon':
        return 'Konnectify Icon'
      case 'badge':
        return 'Badge'
      case 'app-logo':
        return 'App Logo'
      case 'app-name':
        return 'App Name'
      case 'tagline':
        return 'Tagline'
      case 'supporting-text':
        return 'Supporting Text'
      case 'cta-text':
        return 'CTA Text'
      default:
        if (selected.startsWith('multi-logo-')) return 'App Logo'
        return 'Element'
    }
  }

  const [nudgeStep, setNudgeStep] = useState(5)

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-900">{getElementLabel()}</h3>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      {selected === 'konnectify-logo' && (
        <div className="space-y-3">
          <NumberField label="X Position" value={data.logoX} onChange={(logoX) => onDataChange({ ...data, logoX })} />
          <NumberField label="Y Position" value={data.logoY} onChange={(logoY) => onDataChange({ ...data, logoY })} />
          <NudgePad onNudge={(dx, dy) => onDataChange({ ...data, logoX: data.logoX + dx, logoY: data.logoY + dy })} step={nudgeStep} onStepChange={setNudgeStep} />
          <NumberField label="Width" value={data.logoWidth} min={40} max={500} onChange={(logoWidth) => onDataChange({ ...data, logoWidth })} />
          <NumberField label="Height" value={data.logoHeight} min={20} max={300} onChange={(logoHeight) => onDataChange({ ...data, logoHeight })} />
        </div>
      )}

      {selected === 'konnectify-icon' && (
        <div className="space-y-3">
          {templateType === 'multi-app' ? (
            <>
              <NumberField
                label="Center X"
                value={data.multiKonnectifyIconX}
                onChange={(multiKonnectifyIconX) => onDataChange({ ...data, multiKonnectifyIconX })}
              />
              <NumberField
                label="Center Y"
                value={data.multiKonnectifyIconY}
                onChange={(multiKonnectifyIconY) => onDataChange({ ...data, multiKonnectifyIconY })}
              />
              <NudgePad
                onNudge={(dx, dy) =>
                  onDataChange({
                    ...data,
                    multiKonnectifyIconX: data.multiKonnectifyIconX + dx,
                    multiKonnectifyIconY: data.multiKonnectifyIconY + dy,
                  })
                }
                step={nudgeStep}
                onStepChange={setNudgeStep}
              />
              <NumberField
                label="Size"
                value={data.multiKonnectifyIconSize}
                min={90}
                max={320}
                onChange={(multiKonnectifyIconSize) => onDataChange({ ...data, multiKonnectifyIconSize })}
              />
            </>
          ) : (
            <>
              <NumberField
                label="Center X"
                value={data.singleKonnectifyIconX}
                onChange={(singleKonnectifyIconX) => onDataChange({ ...data, singleKonnectifyIconX })}
              />
              <NumberField
                label="Center Y"
                value={data.singleKonnectifyIconY}
                onChange={(singleKonnectifyIconY) => onDataChange({ ...data, singleKonnectifyIconY })}
              />
              <NudgePad
                onNudge={(dx, dy) =>
                  onDataChange({
                    ...data,
                    singleKonnectifyIconX: data.singleKonnectifyIconX + dx,
                    singleKonnectifyIconY: data.singleKonnectifyIconY + dy,
                  })
                }
                step={nudgeStep}
                onStepChange={setNudgeStep}
              />
              <NumberField
                label="Size"
                value={data.singleKonnectifyIconSize}
                min={90}
                max={320}
                onChange={(singleKonnectifyIconSize) => onDataChange({ ...data, singleKonnectifyIconSize })}
              />
            </>
          )}
        </div>
      )}

      {selected === 'badge' && (
        <div className="space-y-3">
          <div>
            <Label className="text-xs text-slate-600">Badge Text</Label>
            <Input
              value={data.badgeText}
              onChange={(e) => onDataChange({ ...data, badgeText: e.target.value })}
              className="mt-1 text-sm"
              placeholder="App"
            />
          </div>
          <NumberField label="X Position" value={data.badgeX} onChange={(badgeX) => onDataChange({ ...data, badgeX })} />
          <NumberField label="Y Position" value={data.badgeY} onChange={(badgeY) => onDataChange({ ...data, badgeY })} />
          <NudgePad onNudge={(dx, dy) => onDataChange({ ...data, badgeX: data.badgeX + dx, badgeY: data.badgeY + dy })} step={nudgeStep} onStepChange={setNudgeStep} />
        </div>
      )}

      {(selected === 'app-logo' || isMultiLogo) && (
        <div className="space-y-3">
          {!isMultiLogo && (
            <>
              <NumberField label="Center X" value={data.appLogoX} onChange={(appLogoX) => onDataChange({ ...data, appLogoX })} />
              <NumberField label="Center Y" value={data.appLogoY} onChange={(appLogoY) => onDataChange({ ...data, appLogoY })} />
              <NudgePad onNudge={(dx, dy) => onDataChange({ ...data, appLogoX: data.appLogoX + dx, appLogoY: data.appLogoY + dy })} step={nudgeStep} onStepChange={setNudgeStep} />
              <NumberField label="Size" value={data.appLogoSize} min={40} max={420} onChange={(appLogoSize) => onDataChange({ ...data, appLogoSize })} />
            </>
          )}
          {isMultiLogo && selectedMultiLogo && (
            <>
              <NumberField
                label="Center X"
                value={selectedMultiLogo.x ?? 600}
                onChange={(x) => {
                  const next = [...data.appLogos]
                  next[multiLogoIndex] = { ...selectedMultiLogo, x }
                  onDataChange({ ...data, appLogos: next })
                }}
              />
              <NumberField
                label="Center Y"
                value={selectedMultiLogo.y ?? 560}
                onChange={(y) => {
                  const next = [...data.appLogos]
                  next[multiLogoIndex] = { ...selectedMultiLogo, y }
                  onDataChange({ ...data, appLogos: next })
                }}
              />
              <NudgePad
                onNudge={(dx, dy) => {
                  const next = [...data.appLogos]
                  next[multiLogoIndex] = {
                    ...selectedMultiLogo,
                    x: (selectedMultiLogo.x ?? 600) + dx,
                    y: (selectedMultiLogo.y ?? 560) + dy,
                  }
                  onDataChange({ ...data, appLogos: next })
                }}
                step={nudgeStep}
                onStepChange={setNudgeStep}
              />
              <NumberField
                label="Size"
                value={selectedMultiLogo.size ?? data.multiKonnectifyIconSize}
                min={70}
                max={240}
                onChange={(size) => {
                  const next = [...data.appLogos]
                  next[multiLogoIndex] = { ...selectedMultiLogo, size }
                  onDataChange({ ...data, appLogos: next })
                }}
              />
            </>
          )}
        </div>
      )}

      {selected === 'app-name' && (
        <div className="space-y-3">
          <div>
            <Label htmlFor="appName" className="text-xs text-slate-600">
              App Name
            </Label>
            <Input
              id="appName"
              value={data.appName}
              onChange={(e) => onDataChange({ ...data, appName: e.target.value })}
              className="mt-1 text-sm"
              placeholder="Enter app name"
            />
          </div>
          <NumberField label="Font Size" value={data.appNameFontSize} min={24} max={120} onChange={(appNameFontSize) => onDataChange({ ...data, appNameFontSize })} />
          <TextStyleControls
            color={data.appNameColor}
            family={data.appNameFontFamily}
            weight={data.appNameFontWeight}
            onColorChange={(appNameColor) => onDataChange({ ...data, appNameColor })}
            onFamilyChange={(appNameFontFamily) => onDataChange({ ...data, appNameFontFamily })}
            onWeightChange={(appNameFontWeight) => onDataChange({ ...data, appNameFontWeight })}
          />
          <NumberField label="X Position" value={data.appNameX} onChange={(appNameX) => onDataChange({ ...data, appNameX })} />
          <NumberField label="Y Position" value={data.appNameY} onChange={(appNameY) => onDataChange({ ...data, appNameY })} />
          <NudgePad onNudge={(dx, dy) => onDataChange({ ...data, appNameX: data.appNameX + dx, appNameY: data.appNameY + dy })} step={nudgeStep} onStepChange={setNudgeStep} />
        </div>
      )}

      {selected === 'tagline' && (
        <div className="space-y-3">
          <div>
            <Label htmlFor="tagline" className="text-xs text-slate-600">
              Tagline
            </Label>
            <textarea
              id="tagline"
              value={data.tagline}
              onChange={(e) => onDataChange({ ...data, tagline: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="Enter tagline"
              rows={4}
            />
          </div>
          <NumberField label="Font Size" value={data.taglineFontSize} min={16} max={72} onChange={(taglineFontSize) => onDataChange({ ...data, taglineFontSize })} />
          <TextStyleControls
            color={data.taglineColor}
            family={data.taglineFontFamily}
            weight={data.taglineFontWeight}
            onColorChange={(taglineColor) => onDataChange({ ...data, taglineColor })}
            onFamilyChange={(taglineFontFamily) => onDataChange({ ...data, taglineFontFamily })}
            onWeightChange={(taglineFontWeight) => onDataChange({ ...data, taglineFontWeight })}
          />
          <NumberField label="X Position" value={data.taglineX} onChange={(taglineX) => onDataChange({ ...data, taglineX })} />
          <NumberField label="Y Position" value={data.taglineY} onChange={(taglineY) => onDataChange({ ...data, taglineY })} />
          <NudgePad onNudge={(dx, dy) => onDataChange({ ...data, taglineX: data.taglineX + dx, taglineY: data.taglineY + dy })} step={nudgeStep} onStepChange={setNudgeStep} />
        </div>
      )}

      {selected === 'supporting-text' && (
        <div className="space-y-3">
          <div>
            <Label htmlFor="supportingText" className="text-xs text-slate-600">
              Supporting Text
            </Label>
            <Input
              id="supportingText"
              value={data.supportingText}
              onChange={(e) => onDataChange({ ...data, supportingText: e.target.value })}
              className="mt-1 text-sm"
              placeholder="Now available on Konnectify"
            />
          </div>
          <NumberField
            label="Font Size"
            value={data.supportingTextFontSize}
            min={18}
            max={68}
            onChange={(supportingTextFontSize) => onDataChange({ ...data, supportingTextFontSize })}
          />
          <TextStyleControls
            color={data.supportingTextColor}
            family={data.supportingTextFontFamily}
            weight={data.supportingTextFontWeight}
            onColorChange={(supportingTextColor) => onDataChange({ ...data, supportingTextColor })}
            onFamilyChange={(supportingTextFontFamily) => onDataChange({ ...data, supportingTextFontFamily })}
            onWeightChange={(supportingTextFontWeight) => onDataChange({ ...data, supportingTextFontWeight })}
          />
          <NumberField label="X Position" value={data.supportingTextX} onChange={(supportingTextX) => onDataChange({ ...data, supportingTextX })} />
          <NumberField label="Y Position" value={data.supportingTextY} onChange={(supportingTextY) => onDataChange({ ...data, supportingTextY })} />
          <NudgePad
            onNudge={(dx, dy) => onDataChange({ ...data, supportingTextX: data.supportingTextX + dx, supportingTextY: data.supportingTextY + dy })}
            step={nudgeStep}
            onStepChange={setNudgeStep}
          />
        </div>
      )}

      {selected === 'cta-text' && (
        <div className="space-y-3">
          <div>
            <Label htmlFor="ctaText" className="text-xs text-slate-600">
              CTA Text
            </Label>
            <Input
              id="ctaText"
              value={data.ctaText}
              onChange={(e) => onDataChange({ ...data, ctaText: e.target.value })}
              className="mt-1 text-sm"
              placeholder="Start automating today →"
            />
          </div>
          <NumberField label="Font Size" value={data.ctaTextFontSize} min={20} max={84} onChange={(ctaTextFontSize) => onDataChange({ ...data, ctaTextFontSize })} />
          <TextStyleControls
            color={data.ctaTextColor}
            family={data.ctaTextFontFamily}
            weight={data.ctaTextFontWeight}
            onColorChange={(ctaTextColor) => onDataChange({ ...data, ctaTextColor })}
            onFamilyChange={(ctaTextFontFamily) => onDataChange({ ...data, ctaTextFontFamily })}
            onWeightChange={(ctaTextFontWeight) => onDataChange({ ...data, ctaTextFontWeight })}
          />
          <NumberField label="X Position" value={data.ctaTextX} onChange={(ctaTextX) => onDataChange({ ...data, ctaTextX })} />
          <NumberField label="Y Position" value={data.ctaTextY} onChange={(ctaTextY) => onDataChange({ ...data, ctaTextY })} />
          <NudgePad onNudge={(dx, dy) => onDataChange({ ...data, ctaTextX: data.ctaTextX + dx, ctaTextY: data.ctaTextY + dy })} step={nudgeStep} onStepChange={setNudgeStep} />
        </div>
      )}
    </div>
  )
}
