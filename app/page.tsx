'use client'

import { useCallback, useState } from 'react'
import { TemplateSelector } from '@/components/template-selector'
import { EditorPanel } from '@/components/editor-panel'
import { PreviewPanel } from '@/components/preview-panel'
import { ElementInspector } from '@/components/element-inspector'
import { Button } from '@/components/ui/button'
import { Copy, Download, Layers3, SlidersHorizontal, Sparkles } from 'lucide-react'

import type { TemplateData } from '@/lib/editor-types'

const defaultTemplateData: TemplateData = {
  themePreset: 'automation-mint',
  appName: 'Shopify',
  tagline: 'Power Shopify with AI workflows. Start automating today.',
  supportingText: 'Now available on Konnectify',
  ctaText: 'Start automating today →',
  appLogo: '',
  appLogos: [],
  gradient: 'mint',
  format: 'square',
  copyText: '',
  hashtags: [],
  logoX: 48,
  logoY: 24,
  logoWidth: 210,
  logoHeight: 42,
  appLogoX: 820,
  appLogoY: 520,
  appLogoSize: 210,
  singleKonnectifyIconX: 345,
  singleKonnectifyIconY: 535,
  singleKonnectifyIconSize: 210,
  multiKonnectifyIconX: 600,
  multiKonnectifyIconY: 560,
  multiKonnectifyIconSize: 140,
  badgeText: 'App',
  badgeX: 1020,
  badgeY: 40,
  appNameX: 600,
  appNameY: 835,
  appNameFontSize: 64,
  appNameColor: '#0A2342',
  appNameFontFamily: 'sans',
  appNameFontWeight: 700,
  taglineX: 600,
  taglineY: 902,
  taglineFontSize: 30,
  taglineColor: '#3F5876',
  taglineFontFamily: 'sans',
  taglineFontWeight: 500,
  supportingTextX: 600,
  supportingTextY: 725,
  supportingTextFontSize: 42,
  supportingTextColor: '#5A6F89',
  supportingTextFontFamily: 'sans',
  supportingTextFontWeight: 500,
  ctaTextX: 600,
  ctaTextY: 997,
  ctaTextFontSize: 52,
  ctaTextColor: '#109989',
  ctaTextFontFamily: 'sans',
  ctaTextFontWeight: 600,
  showPlacementGrid: false,
}

export default function Page() {
  const [selectedTemplate, setSelectedTemplate] = useState<string>('single-app')
  const [selectedElement, setSelectedElement] = useState<string | null>(null)
  const [templateData, setTemplateData] = useState<TemplateData>(defaultTemplateData)

  const handleDownload = async () => {
    const canvas = document.getElementById('post-canvas') as HTMLCanvasElement | null
    if (!canvas) return

    const link = document.createElement('a')
    link.href = canvas.toDataURL('image/png')
    link.download = `linkedin-post-${Date.now()}.png`
    link.click()
  }

  const handleCopyCaptions = () => {
    if (templateData.copyText) {
      navigator.clipboard.writeText(templateData.copyText)
    }
  }

  const handleCopyTextChange = useCallback((text: string) => {
    setTemplateData((prev) => ({ ...prev, copyText: text }))
  }, [])

  const handleHashtagsChange = useCallback((tags: string[]) => {
    setTemplateData((prev) => ({ ...prev, hashtags: tags }))
  }, [])

  const handleSelectTemplate = (template: string) => {
    setSelectedTemplate(template)
    setSelectedElement(null)
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-full px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">LinkedIn Post Generator</h1>
            <p className="text-sm text-slate-600">Create and edit announcement creatives with drag-and-resize controls</p>
          </div>
          <div className="hidden xl:flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2 text-xs text-slate-600 border border-slate-200">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            Canva-style editing
          </div>
          <div className="flex gap-2 shrink-0">
            <Button variant="outline" size="sm" onClick={handleCopyCaptions} disabled={!templateData.copyText}>
              <Copy className="w-4 h-4 mr-2" />
              Copy Caption
            </Button>
            <Button size="sm" onClick={handleDownload}>
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        <div className="w-[22rem] xl:w-[24rem] bg-white/95 border-r border-slate-200 overflow-y-auto">
          <div className="p-4 space-y-6">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-xs font-medium text-slate-700 flex items-center gap-2">
                <Layers3 className="h-3.5 w-3.5 text-slate-500" />
                Templates & Content
              </div>
              <div className="text-[10px] uppercase tracking-wide text-slate-500">{selectedTemplate}</div>
            </div>
            <TemplateSelector selectedTemplate={selectedTemplate} onSelectTemplate={handleSelectTemplate} />
            <EditorPanel templateType={selectedTemplate} data={templateData} onDataChange={setTemplateData} />
          </div>
        </div>

        <div className="flex-1 relative flex items-center justify-center p-8 overflow-auto">
          <PreviewPanel
            templateType={selectedTemplate}
            data={templateData}
            onDataChange={setTemplateData}
            onCopyTextChange={handleCopyTextChange}
            onHashtagsChange={handleHashtagsChange}
            selectedElement={selectedElement}
            onSelectElement={setSelectedElement}
          />
        </div>

        <div className="w-80 bg-white/95 border-l border-slate-200 overflow-y-auto">
          <div className="sticky top-0 z-10 bg-white/90 backdrop-blur-sm border-b border-slate-200 px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-medium text-slate-700 flex items-center gap-2">
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
                Element Inspector
              </div>
              <div className="text-[10px] uppercase tracking-wide text-slate-500">{selectedElement || 'none'}</div>
            </div>
          </div>
          {selectedElement ? (
            <ElementInspector
              templateType={selectedTemplate}
              element={selectedElement}
              data={templateData}
              onDataChange={setTemplateData}
              onClose={() => setSelectedElement(null)}
            />
          ) : (
            <div className="p-6 text-center text-slate-500 space-y-3">
              <p className="text-sm">Click a canvas element to edit position, size, and text styling</p>
              <div className="text-xs rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2">
                Tip: use arrow nudge controls for pixel-perfect alignment
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
