'use client'

import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Zap, GitBranch, Package, Sparkles } from 'lucide-react'

interface TemplateSelectorProps {
  selectedTemplate: string
  onSelectTemplate: (template: string) => void
}

const templates = [
  {
    id: 'single-app',
    name: 'Single App',
    description: 'Announce a new app integration',
    icon: Package,
    color: 'from-blue-500 to-cyan-500',
  },
  {
    id: 'multi-app',
    name: 'Multi App',
    description: 'Showcase multiple integrations at once',
    icon: GitBranch,
    color: 'from-purple-500 to-pink-500',
  },
  {
    id: 'single-tool',
    name: 'Single Tool',
    description: 'Launch a new automation tool',
    icon: Zap,
    color: 'from-amber-500 to-orange-500',
  },
  {
    id: 'feature',
    name: 'Feature Launch',
    description: 'Highlight a new feature or capability',
    icon: Sparkles,
    color: 'from-emerald-500 to-teal-500',
  },
]

export function TemplateSelector({ selectedTemplate, onSelectTemplate }: TemplateSelectorProps) {
  return (
    <Card className="p-5 border-slate-200 shadow-sm">
      <h2 className="text-base font-semibold text-slate-900 mb-3">Template Type</h2>
      <Select value={selectedTemplate} onValueChange={onSelectTemplate}>
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {templates.map((template) => {
            const Icon = template.icon
            return (
              <SelectItem key={template.id} value={template.id}>
                <span className="flex items-center gap-2">
                  <Icon className="w-4 h-4" />
                  {template.name}
                </span>
              </SelectItem>
            )
          })}
        </SelectContent>
      </Select>
    </Card>
  )
}
