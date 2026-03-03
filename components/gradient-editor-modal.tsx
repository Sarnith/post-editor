'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Plus, X } from 'lucide-react'
import type { CustomGradient, GradientStop } from '@/lib/editor-types'

interface SavedGradient extends CustomGradient {
  name: string
}

interface GradientEditorModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (gradient: CustomGradient) => void
  initialGradient?: CustomGradient
}

export function GradientEditorModal({ isOpen, onClose, onSave, initialGradient }: GradientEditorModalProps) {
  const [stops, setStops] = useState<GradientStop[]>(
    initialGradient?.stops || [
      { id: '1', color: '#E0F7F4', position: 0 },
      { id: '2', color: '#C8F1ED', position: 100 },
    ],
  )
  const [angle, setAngle] = useState(initialGradient?.angle || 135)
  const [gradientType, setGradientType] = useState<'linear' | 'radial' | 'conic'>(initialGradient?.type || 'linear')
  const [radialShape, setRadialShape] = useState<'circle' | 'ellipse'>(initialGradient?.radialShape || 'circle')
  const [selectedStopId, setSelectedStopId] = useState<string>(stops[0]?.id || '1')
  const [customGradients, setCustomGradients] = useState<SavedGradient[]>([])
  const previewCanvasRef = useRef<HTMLCanvasElement>(null)

  const drawPreview = useCallback(() => {
    const canvas = previewCanvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = 300
    canvas.height = 150

    let gradient: CanvasGradient

    if (gradientType === 'linear') {
      const angleRad = (angle * Math.PI) / 180
      const centerX = canvas.width / 2
      const centerY = canvas.height / 2
      const distance = Math.max(canvas.width, canvas.height)

      const x0 = centerX - Math.cos(angleRad) * distance
      const y0 = centerY - Math.sin(angleRad) * distance
      const x1 = centerX + Math.cos(angleRad) * distance
      const y1 = centerY + Math.sin(angleRad) * distance

      gradient = ctx.createLinearGradient(x0, y0, x1, y1)
    } else if (gradientType === 'radial') {
      const centerX = canvas.width / 2
      const centerY = canvas.height / 2
      const radius = Math.max(canvas.width, canvas.height) / 2
      gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius)
    } else {
      const centerX = canvas.width / 2
      const centerY = canvas.height / 2
      const startAngle = (angle * Math.PI) / 180
      gradient = ctx.createConicGradient(startAngle, centerX, centerY)
    }

    stops.forEach((stop) => {
      gradient.addColorStop(stop.position / 100, stop.color)
    })

    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }, [angle, gradientType, stops])

  useEffect(() => {
    drawPreview()
  }, [drawPreview, radialShape])

  const addStop = () => {
    if (stops.length >= 5) return

    const newStop: GradientStop = {
      id: Date.now().toString(),
      color: '#000000',
      position: 50,
    }

    setStops([...stops, newStop])
    setSelectedStopId(newStop.id)
  }

  const removeStop = (id: string) => {
    if (stops.length <= 2) return

    const updated = stops.filter((s) => s.id !== id)
    setStops(updated)
    if (selectedStopId === id && updated[0]) {
      setSelectedStopId(updated[0].id)
    }
  }

  const updateStop = (id: string, updates: Partial<GradientStop>) => {
    setStops(stops.map((s) => (s.id === id ? { ...s, ...updates } : s)))
  }

  const saveGradient = () => {
    const gradientId = `custom-${Date.now()}`
    onSave({ stops, angle, type: gradientType, id: gradientId, radialShape })
    onClose()
  }

  const saveAsPreset = () => {
    const name = window.prompt('Enter gradient name:')
    if (!name) return

    const newGradient: SavedGradient = {
      id: `preset-${Date.now()}`,
      name,
      stops,
      angle,
      type: gradientType,
      radialShape,
    }

    setCustomGradients([...customGradients, newGradient])
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Gradient Editor</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <Label className="text-sm font-medium text-slate-700 mb-2 block">Gradient Type</Label>
            <div className="grid grid-cols-3 gap-2">
              {(['linear', 'radial', 'conic'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setGradientType(type)}
                  className={`py-2 px-3 rounded-lg border-2 font-medium text-sm transition ${
                    gradientType === type
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                  }`}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {gradientType === 'radial' && (
            <div>
              <Label className="text-sm font-medium text-slate-700 mb-2 block">Radial Shape</Label>
              <div className="grid grid-cols-2 gap-2">
                {(['circle', 'ellipse'] as const).map((shape) => (
                  <button
                    key={shape}
                    onClick={() => setRadialShape(shape)}
                    className={`py-2 px-3 rounded-lg border-2 font-medium text-sm transition ${
                      radialShape === shape
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {shape.charAt(0).toUpperCase() + shape.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <Label className="text-sm font-medium text-slate-700 mb-2 block">Preview</Label>
            <canvas ref={previewCanvasRef} className="w-full h-32 rounded-lg border border-slate-200 shadow-sm" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-medium text-slate-700">
                {gradientType === 'conic' ? 'Starting Angle' : 'Gradient Angle'}
              </Label>
              <span className="text-sm font-mono bg-slate-100 px-3 py-1 rounded text-slate-700">{angle}°</span>
            </div>
            <Slider value={[angle]} onValueChange={(value) => setAngle(value[0])} min={0} max={360} step={1} className="w-full" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-medium text-slate-700">Color Stops</Label>
              <Button size="sm" variant="outline" onClick={addStop} className="flex items-center gap-1" disabled={stops.length >= 5}>
                <Plus className="w-4 h-4" />
                Add Stop
              </Button>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto">
              {stops.map((stop, index) => (
                <div
                  key={stop.id}
                  onClick={() => setSelectedStopId(stop.id)}
                  className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition ${
                    selectedStopId === stop.id ? 'border-blue-500 bg-blue-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <div className="w-12 h-12 rounded-lg border border-slate-300 shadow-sm flex-shrink-0" style={{ backgroundColor: stop.color }} />

                  <div className="flex-1">
                    <div className="text-xs text-slate-600 mb-1">Stop {index + 1}</div>
                    <input
                      type="color"
                      value={stop.color}
                      onChange={(e) => updateStop(stop.id, { color: e.target.value })}
                      className="w-full h-8 rounded cursor-pointer"
                    />
                  </div>

                  <div className="flex-1">
                    <div className="text-xs text-slate-600 mb-1">Position</div>
                    <div className="flex items-center gap-1">
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={stop.position}
                        onChange={(e) => {
                          const parsed = Number.parseInt(e.target.value, 10)
                          const next = Number.isNaN(parsed) ? 0 : parsed
                          updateStop(stop.id, { position: Math.min(100, Math.max(0, next)) })
                        }}
                        className="w-16 h-8 text-sm"
                      />
                      <span className="text-sm text-slate-500">%</span>
                    </div>
                  </div>

                  {stops.length > 2 && (
                    <Button size="sm" variant="ghost" onClick={() => removeStop(stop.id)} className="text-red-500 hover:bg-red-50">
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {customGradients.length > 0 && (
            <div>
              <Label className="text-sm font-medium text-slate-700 mb-2 block">Saved Gradients</Label>
              <div className="grid grid-cols-3 gap-2">
                {customGradients.map((gradient) => {
                  let gradientStyle = ''
                  if (gradient.type === 'linear') {
                    gradientStyle = `linear-gradient(${gradient.angle}deg, ${gradient.stops.map((s) => `${s.color} ${s.position}%`).join(', ')})`
                  } else if (gradient.type === 'radial') {
                    gradientStyle = `radial-gradient(${gradient.radialShape || 'circle'}, ${gradient.stops
                      .map((s) => `${s.color} ${s.position}%`)
                      .join(', ')})`
                  } else {
                    gradientStyle = `conic-gradient(from ${gradient.angle}deg, ${gradient.stops
                      .map((s) => `${s.color} ${s.position}%`)
                      .join(', ')})`
                  }

                  return (
                    <div
                      key={gradient.id}
                      className="cursor-pointer rounded-lg overflow-hidden border border-slate-200 hover:border-blue-500 transition group"
                      onClick={() => {
                        setStops(gradient.stops)
                        setAngle(gradient.angle)
                        setGradientType(gradient.type)
                        if (gradient.radialShape) {
                          setRadialShape(gradient.radialShape)
                        }
                      }}
                    >
                      <div className="w-full h-16" style={{ background: gradientStyle }} />
                      <div className="text-xs p-1 text-center text-slate-600 group-hover:text-blue-600 truncate">{gradient.name}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex items-center justify-between pt-6 border-t">
          <Button variant="outline" onClick={saveAsPreset}>
            Save as Preset
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={saveGradient} className="bg-blue-600 hover:bg-blue-700">
              Apply Gradient
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
