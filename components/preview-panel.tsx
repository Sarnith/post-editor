'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { InteractiveCanvas } from '@/components/interactive-canvas'
import { CheckCircle2, Copy } from 'lucide-react'
import type { TemplateData, TemplateType } from '@/lib/editor-types'

interface PreviewPanelProps {
  templateType: string
  data: TemplateData
  onDataChange: (data: TemplateData) => void
  onCopyTextChange: (text: string) => void
  onHashtagsChange: (tags: string[]) => void
  selectedElement?: string | null
  onSelectElement?: (element: string | null) => void
}

const generateSuggestions = (templateType: TemplateType, appName: string) => {
  const appNameClean = appName || 'new integration'

  const suggestions: Record<TemplateType, { caption: string; hashtags: string[] }> = {
    'single-app': {
      caption: `Excited to announce that ${appNameClean} is now available on Konnectify!\n\nAutomate your workflows with seamless ${appNameClean} integration. Connect, automate, and scale faster.\n\nReady to get started? Explore the integration today.`,
      hashtags: ['#Konnectify', '#Automation', '#Integration', '#Workflow', '#AI', '#Productivity'],
    },
    'multi-app': {
      caption: `We are expanding Konnectify's ecosystem.\n\nNew integrations are now available: ${appNameClean} and more.\n\nBuild stronger workflows by combining your favorite tools in one automation layer.`,
      hashtags: ['#Konnectify', '#Automation', '#Integration', '#NoCode', '#Productivity', '#BusinessTools'],
    },
    'single-tool': {
      caption: `Introducing a powerful new automation tool in Konnectify.\n\n${appNameClean} is now live and ready to improve your workflow reliability and speed.\n\nTry it in your next automation flow.`,
      hashtags: ['#AutomationTools', '#Konnectify', '#Workflow', '#BusinessAutomation', '#Innovation', '#AI'],
    },
    feature: {
      caption: `New feature launch: ${appNameClean}.\n\nThis release unlocks more control and flexibility for your automation workflows.\n\nExplore the feature today and share feedback with us.`,
      hashtags: ['#Konnectify', '#NewFeature', '#Automation', '#ProductUpdate', '#Innovation', '#Workflow'],
    },
  }

  return suggestions[templateType]
}

export function PreviewPanel({
  templateType,
  data,
  onDataChange,
  onCopyTextChange,
  onHashtagsChange,
  selectedElement,
  onSelectElement,
}: PreviewPanelProps) {
  const typedTemplate = templateType as TemplateType
  const suggestions = useMemo(() => generateSuggestions(typedTemplate, data.appName), [typedTemplate, data.appName])
  const [copiedCaption, setCopiedCaption] = useState(false)
  const [copiedHashtags, setCopiedHashtags] = useState(false)

  useEffect(() => {
    onCopyTextChange(suggestions.caption)
    onHashtagsChange(suggestions.hashtags)
  }, [suggestions, onCopyTextChange, onHashtagsChange])

  const handleCopyCaption = () => {
    navigator.clipboard.writeText(suggestions.caption)
    setCopiedCaption(true)
    setTimeout(() => setCopiedCaption(false), 2000)
  }

  const handleCopyHashtags = () => {
    navigator.clipboard.writeText(suggestions.hashtags.join(' '))
    setCopiedHashtags(true)
    setTimeout(() => setCopiedHashtags(false), 2000)
  }

  return (
    <div className="space-y-6 w-full max-w-[900px]">
      <div>
        <Card className="p-4 bg-white overflow-hidden">
          <InteractiveCanvas
            templateType={templateType}
            data={data}
            onDataChange={onDataChange}
            format={data.format}
            selectedElement={selectedElement}
            onSelectElement={onSelectElement}
          />
        </Card>
        <p className="text-xs text-slate-500 mt-2 text-center">Drag layers, resize with handles, and tune properties in the right panel</p>
      </div>

      <Card className="p-4">
        <h3 className="font-semibold text-slate-900 mb-3 flex items-center justify-between">
          Suggested Caption
          <Button size="sm" variant="ghost" onClick={handleCopyCaption} className="h-8">
            {copiedCaption ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
          </Button>
        </h3>
        <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">{suggestions.caption}</p>
      </Card>

      <Card className="p-4">
        <h3 className="font-semibold text-slate-900 mb-3 flex items-center justify-between">
          Recommended Hashtags
          <Button size="sm" variant="ghost" onClick={handleCopyHashtags} className="h-8">
            {copiedHashtags ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
          </Button>
        </h3>
        <div className="flex flex-wrap gap-2">
          {suggestions.hashtags.map((tag) => (
            <Badge key={tag} variant="secondary" className="cursor-pointer hover:bg-slate-300">
              {tag}
            </Badge>
          ))}
        </div>
      </Card>
    </div>
  )
}
