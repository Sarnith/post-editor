"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import type { CanvasElementId, CustomGradient, TemplateData, TemplateType } from "@/lib/editor-types";

interface InteractiveCanvasProps {
	templateType: string;
	data: TemplateData;
	onDataChange: (data: TemplateData) => void;
	format: string;
	selectedElement?: string | null;
	onSelectElement?: (element: string | null) => void;
}

interface Rect {
	x: number;
	y: number;
	width: number;
	height: number;
}

interface DragState {
	element: CanvasElementId;
	mode: "move" | "resize";
	startMouseX: number;
	startMouseY: number;
	startBounds: Rect;
	startData: TemplateData;
}

const CANVAS_SIZE = 1200;
const SELECTION_COLOR = "#4F46E5";

const gradientMap: Record<string, { from: string; to: string }> = {
	mint: { from: "#EEF4F2", to: "#BFE5D8" },
	blue: { from: "#E8E7FF", to: "#D9D6FF" },
	teal: { from: "#1DD1A1", to: "#13A494" },
	vibrant: { from: "#5B5EFF", to: "#4F7FFF" },
	ocean: { from: "#06B6D4", to: "#0891B2" },
	dark: { from: "#0F172A", to: "#1E293B" },
};

function clamp(value: number, min: number, max: number) {
	return Math.max(min, Math.min(max, value));
}

function pointInRect(point: { x: number; y: number }, rect: Rect) {
	return (
		point.x >= rect.x &&
		point.x <= rect.x + rect.width &&
		point.y >= rect.y &&
		point.y <= rect.y + rect.height
	);
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
	const words = text.split(" ");
	const lines: string[] = [];
	let line = "";

	for (const word of words) {
		const testLine = line ? `${line} ${word}` : word;
		if (ctx.measureText(testLine).width > maxWidth && line) {
			lines.push(line);
			line = word;
		} else {
			line = testLine;
		}
	}

	if (line) lines.push(line);
	return lines;
}

function drawContainedImageInCircle(
	ctx: CanvasRenderingContext2D,
	image: HTMLImageElement,
	centerX: number,
	centerY: number,
	diameter: number,
) {
	const radius = diameter / 2;
	const imageRatio = image.width / image.height;
	const boxRatio = 1;

	let drawWidth = diameter;
	let drawHeight = diameter;

	if (imageRatio > boxRatio) {
		drawHeight = diameter;
		drawWidth = diameter * imageRatio;
	} else {
		drawWidth = diameter;
		drawHeight = diameter / imageRatio;
	}

	const drawX = centerX - drawWidth / 2;
	const drawY = centerY - drawHeight / 2;

	ctx.save();
	ctx.beginPath();
	ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
	ctx.clip();
	ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight);
	ctx.restore();
}

function drawContainedImageInRect(
	ctx: CanvasRenderingContext2D,
	image: HTMLImageElement,
	x: number,
	y: number,
	width: number,
	height: number,
) {
	const imageRatio = image.width / image.height;
	const boxRatio = width / height;

	let drawWidth = width;
	let drawHeight = height;

	if (imageRatio > boxRatio) {
		drawWidth = width;
		drawHeight = width / imageRatio;
	} else {
		drawHeight = height;
		drawWidth = height * imageRatio;
	}

	const drawX = x + (width - drawWidth) / 2;
	const drawY = y + (height - drawHeight) / 2;
	ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight);
}

function drawSubtleBackgroundDetails(
	ctx: CanvasRenderingContext2D,
	isDark: boolean,
	themePreset: TemplateData["themePreset"],
) {
	const gridColor =
		themePreset === "enterprise-blueprint"
			? "rgba(30,115,232,0.05)"
			: isDark
				? "rgba(255,255,255,0.04)"
				: "rgba(15,23,42,0.045)";
	const circleStroke =
		themePreset === "enterprise-blueprint"
			? "rgba(30,115,232,0.06)"
			: isDark
				? "rgba(255,255,255,0.06)"
				: "rgba(15,23,42,0.04)";
	const glowColor =
		themePreset === "enterprise-blueprint"
			? "rgba(59,130,246,0.08)"
			: isDark
				? "rgba(255,255,255,0.05)"
				: "rgba(67,190,154,0.08)";

	// Background decorative grid pattern
	ctx.save();
	ctx.strokeStyle = gridColor;
	ctx.lineWidth = 1;
	const spacing = 56;
	for (let x = 0; x <= CANVAS_SIZE; x += spacing) {
		ctx.beginPath();
		ctx.moveTo(x, 0);
		ctx.lineTo(x, CANVAS_SIZE);
		ctx.stroke();
	}
	for (let y = 0; y <= CANVAS_SIZE; y += spacing) {
		ctx.beginPath();
		ctx.moveTo(0, y);
		ctx.lineTo(CANVAS_SIZE, y);
		ctx.stroke();
	}
	ctx.restore();

	// Soft decorative circles around center
	ctx.save();
	ctx.strokeStyle = circleStroke;
	ctx.lineWidth = 1;
	const centerX = CANVAS_SIZE / 2;
	const centerY = CANVAS_SIZE / 2;
	[120, 180, 240, 300].forEach((radius) => {
		ctx.beginPath();
		ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
		ctx.stroke();
	});
	ctx.restore();

	// Very soft corner glow
	const glow = ctx.createRadialGradient(120, 1080, 0, 120, 1080, 360);
	glow.addColorStop(0, glowColor);
	glow.addColorStop(1, "rgba(0,0,0,0)");
	ctx.fillStyle = glow;
	ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
}

function getMotifPalette(themePreset: TemplateData["themePreset"]) {
	if (themePreset === "enterprise-blueprint") {
		return {
			ring: "rgba(30,115,232,0.2)",
			core: "rgba(30,115,232,0.1)",
			nodeOuter: "rgba(255,255,255,0.76)",
			nodeInner: "rgba(30,115,232,0.7)",
			stroke: "rgba(30,115,232,0.36)",
		};
	}
	if (themePreset === "data-flow-dark") {
		return {
			ring: "rgba(47,212,184,0.26)",
			core: "rgba(47,212,184,0.14)",
			nodeOuter: "rgba(203,213,225,0.76)",
			nodeInner: "rgba(47,212,184,0.8)",
			stroke: "rgba(47,212,184,0.45)",
		};
	}
	return {
		ring: "rgba(14,156,140,0.2)",
		core: "rgba(14,156,140,0.1)",
		nodeOuter: "rgba(255,255,255,0.74)",
		nodeInner: "rgba(14,156,140,0.68)",
		stroke: "rgba(14,156,140,0.35)",
	};
}

function drawOrbitSignalMotif(
	ctx: CanvasRenderingContext2D,
	themePreset: TemplateData["themePreset"],
	centerX = 600,
	centerY = 560,
) {
	const palette = getMotifPalette(themePreset);

	ctx.save();

	[120, 180, 250, 330].forEach((radius, i) => {
		ctx.strokeStyle = palette.ring;
		ctx.lineWidth = i === 0 ? 1.8 : 1.2;
		ctx.beginPath();
		ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
		ctx.stroke();
	});

	const glow = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 220);
	glow.addColorStop(0, palette.core);
	glow.addColorStop(1, "rgba(0,0,0,0)");
	ctx.fillStyle = glow;
	ctx.beginPath();
	ctx.arc(centerX, centerY, 220, 0, Math.PI * 2);
	ctx.fill();

	const nodeAngles = [0.2, 1.8, 3.4, 5.1];
	nodeAngles.forEach((angle) => {
		const r = 310;
		const x = centerX + Math.cos(angle) * r;
		const y = centerY + Math.sin(angle) * r;
		ctx.fillStyle = palette.nodeOuter;
		ctx.strokeStyle = palette.stroke;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(x, y, 16, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();

		ctx.fillStyle = palette.nodeInner;
		ctx.beginPath();
		ctx.arc(x, y, 5, 0, Math.PI * 2);
		ctx.fill();
	});

	ctx.restore();
}

function drawSingleAppFlowMotif(ctx: CanvasRenderingContext2D, themePreset: TemplateData["themePreset"]) {
	const palette = getMotifPalette(themePreset);
	const stroke = palette.ring;
	const highlight = palette.stroke;

	ctx.save();
	ctx.lineCap = "round";

	// layered stream paths to imply automation flow
	const paths = [
		{ y: 260, amp: 22, phase: 0.2 },
		{ y: 310, amp: 18, phase: 0.9 },
		{ y: 360, amp: 26, phase: 1.6 },
	];
	paths.forEach((p, idx) => {
		ctx.strokeStyle = idx === 1 ? highlight : stroke;
		ctx.lineWidth = idx === 1 ? 2.2 : 1.4;
		ctx.beginPath();
		for (let x = 60; x <= 1140; x += 16) {
			const y = p.y + Math.sin(x * 0.012 + p.phase) * p.amp;
			if (x === 60) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		}
		ctx.stroke();
	});

	// subtle node chain
	const nodes = [
		{ x: 180, y: 300 },
		{ x: 330, y: 286 },
		{ x: 470, y: 315 },
		{ x: 620, y: 298 },
		{ x: 790, y: 322 },
		{ x: 960, y: 304 },
	];
	nodes.forEach((n, i) => {
		ctx.fillStyle = i % 2 === 0 ? palette.nodeOuter : palette.core;
		ctx.strokeStyle = palette.stroke;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(n.x, n.y, i % 2 === 0 ? 6 : 4, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
	});

	ctx.restore();
}

function drawMultiAppConstellationMotif(ctx: CanvasRenderingContext2D, themePreset: TemplateData["themePreset"]) {
	const palette = getMotifPalette(themePreset);
	const centerX = 600;
	const centerY = 560;

	ctx.save();

	// mesh ring guides
	[240, 320].forEach((r, i) => {
		ctx.strokeStyle = i === 0 ? palette.stroke : palette.ring;
		ctx.lineWidth = i === 0 ? 1.4 : 1;
		ctx.beginPath();
		ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
		ctx.stroke();
	});

	// radial beams from center (hub-and-spoke but softer than orbit)
	ctx.strokeStyle = palette.ring;
	ctx.lineWidth = 1.2;
	for (let a = -0.9; a <= Math.PI * 2 - 0.9; a += Math.PI / 4) {
		const x = centerX + Math.cos(a) * 340;
		const y = centerY + Math.sin(a) * 340;
		ctx.beginPath();
		ctx.moveTo(centerX, centerY);
		ctx.lineTo(x, y);
		ctx.stroke();
	}

	// outer micro nodes
	for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
		const x = centerX + Math.cos(a) * 340;
		const y = centerY + Math.sin(a) * 340;
		ctx.fillStyle = palette.nodeOuter;
		ctx.strokeStyle = palette.stroke;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(x, y, 5, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();
	}

	ctx.restore();
}

function resolveFontFamily(family: "sans" | "serif" | "mono") {
	if (family === "serif") return "Georgia, Cambria, Times New Roman, serif";
	if (family === "mono") return "SFMono-Regular, Menlo, Monaco, Consolas, monospace";
	return "Avenir Next, Segoe UI, Helvetica Neue, Arial, sans-serif";
}

function makeFont(size: number, weight: number, family: "sans" | "serif" | "mono") {
	return `${weight} ${size}px ${resolveFontFamily(family)}`;
}

function getMultiLogoPlacement(data: TemplateData, index: number, total: number) {
	const ringRadius = 280;
	const fallbackSize = data.multiKonnectifyIconSize;
	const logo = data.appLogos[index];
	const angle = (index / Math.max(1, total)) * Math.PI * 2 - Math.PI / 2;
	const defaultX = 600 + Math.cos(angle) * ringRadius;
	const defaultY = 560 + Math.sin(angle) * ringRadius;

	return {
		x: logo?.x ?? defaultX,
		y: logo?.y ?? defaultY,
		size: logo?.size ?? fallbackSize,
	};
}

function getKonnectifyIconPlacement(templateType: TemplateType, data: TemplateData) {
	if (templateType === "multi-app") {
		return {
			x: data.multiKonnectifyIconX,
			y: data.multiKonnectifyIconY,
			size: data.multiKonnectifyIconSize,
		};
	}

	return {
		x: data.singleKonnectifyIconX,
		y: data.singleKonnectifyIconY,
		size: data.singleKonnectifyIconSize,
	};
}

function createGradient(
	ctx: CanvasRenderingContext2D,
	gradientId: string,
	customGradient?: CustomGradient,
): CanvasGradient {
	if (customGradient) {
		const center = CANVAS_SIZE / 2;

		if (customGradient.type === "radial") {
			const radial = ctx.createRadialGradient(center, center, 0, center, center, CANVAS_SIZE / 2);
			customGradient.stops.forEach((stop) => radial.addColorStop(stop.position / 100, stop.color));
			return radial;
		}

		if (customGradient.type === "conic") {
			const conic = ctx.createConicGradient((customGradient.angle * Math.PI) / 180, center, center);
			customGradient.stops.forEach((stop) => conic.addColorStop(stop.position / 100, stop.color));
			return conic;
		}

		const angleRad = (customGradient.angle * Math.PI) / 180;
		const distance = CANVAS_SIZE;
		const x0 = center - Math.cos(angleRad) * distance;
		const y0 = center - Math.sin(angleRad) * distance;
		const x1 = center + Math.cos(angleRad) * distance;
		const y1 = center + Math.sin(angleRad) * distance;
		const linear = ctx.createLinearGradient(x0, y0, x1, y1);
		customGradient.stops.forEach((stop) => linear.addColorStop(stop.position / 100, stop.color));
		return linear;
	}

	const colors = gradientMap[gradientId] || gradientMap.mint;
	const gradient = ctx.createLinearGradient(0, 0, CANVAS_SIZE, CANVAS_SIZE);
	gradient.addColorStop(0, colors.from);
	gradient.addColorStop(1, colors.to);
	return gradient;
}

function getBounds(
	templateType: TemplateType,
	data: TemplateData,
	element: CanvasElementId,
	ctx: CanvasRenderingContext2D,
): Rect | null {
	if (element === "konnectify-logo") {
		return { x: data.logoX, y: data.logoY, width: data.logoWidth, height: data.logoHeight };
	}

	if (element === "badge") {
		return { x: data.badgeX, y: data.badgeY, width: 150, height: 42 };
	}

	if (element === "konnectify-icon") {
		if (templateType !== "single-app" && templateType !== "multi-app") return null;
		const placement = getKonnectifyIconPlacement(templateType, data);
		return {
			x: placement.x - placement.size / 2,
			y: placement.y - placement.size / 2,
			width: placement.size,
			height: placement.size,
		};
	}

	if (element === "app-logo") {
		if (templateType === "multi-app") return null;
		return {
			x: data.appLogoX - data.appLogoSize / 2,
			y: data.appLogoY - data.appLogoSize / 2,
			width: data.appLogoSize,
			height: data.appLogoSize,
		};
	}

	if (element.startsWith("multi-logo-")) {
		if (templateType !== "multi-app") return null;
		const index = Number.parseInt(element.replace("multi-logo-", ""), 10);
		if (Number.isNaN(index) || index < 0 || index >= data.appLogos.length) return null;
		const placement = getMultiLogoPlacement(data, index, Math.min(data.appLogos.length, 5));
		return {
			x: placement.x - placement.size / 2,
			y: placement.y - placement.size / 2,
			width: placement.size,
			height: placement.size,
		};
	}

	if (element === "app-name") {
		ctx.save();
		ctx.font = makeFont(data.appNameFontSize, data.appNameFontWeight, data.appNameFontFamily);
		const width = Math.max(220, ctx.measureText(data.appName || "Title").width + 20);
		ctx.restore();
		return {
			x: data.appNameX - width / 2,
			y: data.appNameY - data.appNameFontSize,
			width,
			height: data.appNameFontSize + 18,
		};
	}

	if (element === "tagline") {
		ctx.save();
		ctx.font = makeFont(data.taglineFontSize, data.taglineFontWeight, data.taglineFontFamily);
		const width = clamp(ctx.measureText(data.tagline || "Tagline").width + 20, 240, 1040);
		ctx.restore();
		return {
			x: data.taglineX - width / 2,
			y: data.taglineY - data.taglineFontSize,
			width,
			height: data.taglineFontSize + 16,
		};
	}

	if (element === "supporting-text") {
		ctx.save();
		ctx.font = makeFont(data.supportingTextFontSize, data.supportingTextFontWeight, data.supportingTextFontFamily);
		const width = clamp(ctx.measureText(data.supportingText || "Supporting text").width + 20, 260, 980);
		ctx.restore();
		return {
			x: data.supportingTextX - width / 2,
			y: data.supportingTextY - data.supportingTextFontSize,
			width,
			height: data.supportingTextFontSize + 16,
		};
	}

	if (element === "cta-text") {
		ctx.save();
		ctx.font = makeFont(data.ctaTextFontSize, data.ctaTextFontWeight, data.ctaTextFontFamily);
		const width = clamp(ctx.measureText(data.ctaText || "CTA").width + 20, 260, 1040);
		ctx.restore();
		return {
			x: data.ctaTextX - width / 2,
			y: data.ctaTextY - data.ctaTextFontSize,
			width,
			height: data.ctaTextFontSize + 18,
		};
	}

	return null;
}

function drawSelection(ctx: CanvasRenderingContext2D, rect: Rect, isResizable: boolean) {
	const pad = 6;
	ctx.save();
	ctx.setLineDash([5, 4]);
	ctx.lineWidth = 2;
	ctx.strokeStyle = SELECTION_COLOR;
	ctx.strokeRect(rect.x - pad, rect.y - pad, rect.width + pad * 2, rect.height + pad * 2);
	ctx.setLineDash([]);

	if (isResizable) {
		const handleSize = 14;
		const hx = rect.x + rect.width + pad;
		const hy = rect.y + rect.height + pad;
		ctx.fillStyle = SELECTION_COLOR;
		ctx.fillRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize);
		ctx.strokeStyle = "#FFFFFF";
		ctx.lineWidth = 1.5;
		ctx.strokeRect(hx - handleSize / 2, hy - handleSize / 2, handleSize, handleSize);
	}

	ctx.restore();
}

export function InteractiveCanvas({
	templateType,
	data,
	onDataChange,
	selectedElement,
	onSelectElement,
}: InteractiveCanvasProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const dragStateRef = useRef<DragState | null>(null);
	const [cursor, setCursor] = useState("default");
	const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
	const loadingImagesRef = useRef<Set<string>>(new Set());
	const [imageVersion, setImageVersion] = useState(0);
	const rafRef = useRef<number | null>(null);
	const pendingDataRef = useRef<TemplateData | null>(null);

	const typedTemplate = useMemo(() => templateType as TemplateType, [templateType]);
	const isDark = data.gradient === "dark";

	const scheduleDataUpdate = useCallback(
		(nextData: TemplateData) => {
			pendingDataRef.current = nextData;
			if (rafRef.current !== null) return;

			rafRef.current = window.requestAnimationFrame(() => {
				rafRef.current = null;
				const pending = pendingDataRef.current;
				if (pending) {
					onDataChange(pending);
					pendingDataRef.current = null;
				}
			});
		},
		[onDataChange],
	);

	useEffect(() => {
		return () => {
			if (rafRef.current !== null) {
				window.cancelAnimationFrame(rafRef.current);
			}
		};
	}, []);

	const getCachedImage = useCallback((src: string) => {
		if (!src) return null;

		const cached = imageCacheRef.current.get(src);
		if (cached) return cached;

		if (loadingImagesRef.current.has(src)) return null;

		loadingImagesRef.current.add(src);
		const img = new Image();
		img.crossOrigin = "anonymous";
		img.onload = () => {
			imageCacheRef.current.set(src, img);
			loadingImagesRef.current.delete(src);
			setImageVersion((v) => v + 1);
		};
		img.onerror = () => {
			loadingImagesRef.current.delete(src);
		};
		img.src = src;

		return null;
	}, []);

	const renderCanvas = useCallback(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;

		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

		const background = createGradient(ctx, data.gradient, data.customGradient);
		ctx.fillStyle = background;
		ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
		drawSubtleBackgroundDetails(ctx, isDark, data.themePreset);
		if (typedTemplate === "single-app") {
			drawSingleAppFlowMotif(ctx, data.themePreset);
		} else if (typedTemplate === "multi-app") {
			drawMultiAppConstellationMotif(ctx, data.themePreset);
		} else {
			drawOrbitSignalMotif(ctx, data.themePreset, data.appLogoX || 600, data.appLogoY || 560);
		}

		const textPrimary = isDark ? "rgba(255,255,255,0.98)" : "rgba(15,23,42,0.98)";
		const textSecondary = isDark ? "rgba(255,255,255,0.85)" : "rgba(51,65,85,0.9)";

		const konnectifyLogo = getCachedImage("/konnectify-logo-white.svg");
		if (konnectifyLogo) {
			drawContainedImageInRect(ctx, konnectifyLogo, data.logoX, data.logoY, data.logoWidth, data.logoHeight);
		}

		ctx.fillStyle = isDark ? "rgba(255,255,255,0.24)" : "rgba(255,255,255,0.56)";
		ctx.strokeStyle = isDark ? "rgba(255,255,255,0.45)" : "rgba(255,255,255,0.75)";
		ctx.lineWidth = 1.5;
		const badgeWidth = 150;
		const badgeHeight = 42;
		const badgeRadius = 21;
		const bx = data.badgeX;
		const by = data.badgeY;
		ctx.beginPath();
		ctx.roundRect(bx, by, badgeWidth, badgeHeight, badgeRadius);
		ctx.fill();
		ctx.stroke();

		ctx.fillStyle = textPrimary;
		ctx.font = "bold 18px sans-serif";
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText(data.badgeText || "App", bx + badgeWidth / 2, by + badgeHeight / 2);

		const centerLogo = getCachedImage("/konnectify-center-logo.svg");

		if (typedTemplate === "single-app") {
			if (centerLogo) {
				const icon = getKonnectifyIconPlacement(typedTemplate, data);
				ctx.drawImage(
					centerLogo,
					icon.x - icon.size / 2,
					icon.y - icon.size / 2,
					icon.size,
					icon.size,
				);
			}

			const appLogo = getCachedImage(data.appLogo);
			if (appLogo) {
				drawContainedImageInCircle(ctx, appLogo, data.appLogoX, data.appLogoY, data.appLogoSize);
			}

			// Supporting line to tighten vertical rhythm and reduce empty visual gaps
			ctx.fillStyle = data.supportingTextColor;
			ctx.font = makeFont(data.supportingTextFontSize, data.supportingTextFontWeight, data.supportingTextFontFamily);
			ctx.textAlign = "center";
			ctx.fillText(data.supportingText || "Now available on Konnectify", data.supportingTextX, data.supportingTextY);

			ctx.fillStyle = data.appNameColor;
			ctx.font = makeFont(data.appNameFontSize, data.appNameFontWeight, data.appNameFontFamily);
			ctx.textAlign = "center";
			ctx.textBaseline = "alphabetic";
			ctx.fillText(data.appName, data.appNameX, data.appNameY);

			ctx.fillStyle = data.taglineColor;
			ctx.font = makeFont(data.taglineFontSize, data.taglineFontWeight, data.taglineFontFamily);
			const lines = wrapText(ctx, data.tagline, 980);
			lines.forEach((line, index) => {
				ctx.fillText(line, data.taglineX, data.taglineY + index * (data.taglineFontSize + 8));
			});

			ctx.fillStyle = data.ctaTextColor;
			ctx.font = makeFont(data.ctaTextFontSize, data.ctaTextFontWeight, data.ctaTextFontFamily);
			ctx.fillText(data.ctaText || "Start automating today →", data.ctaTextX, data.ctaTextY);
		}

		if (typedTemplate === "multi-app") {
			ctx.fillStyle = textPrimary;
			ctx.font = `bold ${data.appNameFontSize}px sans-serif`;
			ctx.textAlign = "center";
			ctx.fillText(data.appName || "Powerful Integrations", data.appNameX, data.appNameY);

			ctx.fillStyle = textSecondary;
			ctx.font = `${data.taglineFontSize}px sans-serif`;
			const lines = wrapText(ctx, data.tagline, 1020);
			lines.forEach((line, index) => {
				ctx.fillText(line, data.taglineX, data.taglineY + index * (data.taglineFontSize + 8));
			});

			ctx.fillStyle = data.ctaTextColor;
			ctx.font = makeFont(data.ctaTextFontSize, data.ctaTextFontWeight, data.ctaTextFontFamily);
			ctx.fillText(data.ctaText || "Start automating today →", data.ctaTextX, data.ctaTextY);

			if (centerLogo) {
				const icon = getKonnectifyIconPlacement(typedTemplate, data);
				ctx.drawImage(
					centerLogo,
					icon.x - icon.size / 2,
					icon.y - icon.size / 2,
					icon.size,
					icon.size,
				);
			}

			const logos = data.appLogos.slice(0, 5);

			logos.forEach((logo, index) => {
				const image = getCachedImage(logo.url);
				if (!image) return;

				const placement = getMultiLogoPlacement(data, index, logos.length);
				const x = placement.x;
				const y = placement.y;

				drawContainedImageInCircle(ctx, image, x, y, placement.size);
			});
		}

		if (typedTemplate === "single-tool" || typedTemplate === "feature") {
			const appLogo = getCachedImage(data.appLogo);

			const glowX = data.appLogoX;
			const glowY = data.appLogoY;

			ctx.fillStyle = isDark ? "rgba(255,255,255,0.09)" : "rgba(255,255,255,0.22)";
			ctx.beginPath();
			ctx.arc(glowX, glowY, 220, 0, Math.PI * 2);
			ctx.fill();

			if (appLogo) {
				drawContainedImageInCircle(ctx, appLogo, data.appLogoX, data.appLogoY, data.appLogoSize);
			}

			if (typedTemplate === "feature") {
				ctx.fillStyle = "#4F46E5";
				ctx.font = "bold 22px sans-serif";
				ctx.fillText("New Feature Available", data.appNameX, data.appNameY - 90);
			}

			ctx.fillStyle = textPrimary;
			ctx.font = `bold ${data.appNameFontSize}px sans-serif`;
			ctx.textAlign = "center";
			ctx.fillText(data.appName, data.appNameX, data.appNameY);

			ctx.fillStyle = textSecondary;
			ctx.font = `${data.taglineFontSize}px sans-serif`;
			const lines = wrapText(ctx, data.tagline, 980);
			lines.forEach((line, index) => {
				ctx.fillText(line, data.taglineX, data.taglineY + index * (data.taglineFontSize + 8));
			});

			ctx.fillStyle = data.ctaTextColor;
			ctx.font = makeFont(data.ctaTextFontSize, data.ctaTextFontWeight, data.ctaTextFontFamily);
			ctx.fillText(data.ctaText || "Start automating today →", data.ctaTextX, data.ctaTextY);
		}

		if (selectedElement) {
			const element = selectedElement as CanvasElementId;
			const bounds = getBounds(typedTemplate, data, element, ctx);
			if (bounds) {
				drawSelection(ctx, bounds, element !== "badge");
			}
		}
	}, [data, getCachedImage, isDark, selectedElement, typedTemplate]);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;

		canvas.width = CANVAS_SIZE;
		canvas.height = CANVAS_SIZE;
	}, []);

	useEffect(() => {
		renderCanvas();
	}, [renderCanvas]);

	useEffect(() => {
		renderCanvas();
	}, [imageVersion, renderCanvas]);

	const getCanvasMouse = (e: React.MouseEvent<HTMLCanvasElement>) => {
		const canvas = canvasRef.current;
		if (!canvas) return null;

		const rect = canvas.getBoundingClientRect();
		const scale = CANVAS_SIZE / rect.width;

		return {
			x: (e.clientX - rect.left) * scale,
			y: (e.clientY - rect.top) * scale,
		};
	};

	const getSelectionHandleRect = (rect: Rect) => {
		const pad = 6;
		const size = 26;
		return {
			x: rect.x + rect.width + pad - size / 2,
			y: rect.y + rect.height + pad - size / 2,
			width: size,
			height: size,
		};
	};

	const editableElements: CanvasElementId[] = [
		"tagline",
		"app-name",
		"supporting-text",
		"cta-text",
		"app-logo",
		"badge",
		"konnectify-logo",
		...(typedTemplate === "single-app" || typedTemplate === "multi-app"
			? (["konnectify-icon"] as CanvasElementId[])
			: []),
		...(typedTemplate === "multi-app"
			? data.appLogos.slice(0, 5).map((_, index) => `multi-logo-${index}` as CanvasElementId)
			: []),
	];

	const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
		const point = getCanvasMouse(e);
		const canvas = canvasRef.current;
		if (!point || !canvas) return;

		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		for (const element of editableElements) {
			const bounds = getBounds(typedTemplate, data, element, ctx);
			if (!bounds) continue;

			const handleRect = element !== "badge" ? getSelectionHandleRect(bounds) : null;
			const onHandle = handleRect ? pointInRect(point, handleRect) : false;
			const inBounds = pointInRect(point, bounds);
			if (!inBounds && !onHandle) continue;

			onSelectElement?.(element);

			const mode: "move" | "resize" = element !== "badge" && onHandle ? "resize" : "move";

			dragStateRef.current = {
				element,
				mode,
				startMouseX: point.x,
				startMouseY: point.y,
				startBounds: bounds,
				startData: data,
			};

			setCursor(mode === "move" ? "grabbing" : "nwse-resize");
			return;
		}

		onSelectElement?.(null);
	};

	const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
		const point = getCanvasMouse(e);
		const canvas = canvasRef.current;
		if (!point || !canvas) return;

		const ctx = canvas.getContext("2d");
		if (!ctx) return;

		const dragState = dragStateRef.current;
		if (!dragState) {
			let nextCursor = "default";
			for (const element of editableElements) {
				const bounds = getBounds(typedTemplate, data, element, ctx);
				if (!bounds) continue;

				const handleRect = element !== "badge" ? getSelectionHandleRect(bounds) : null;
				const onHandle = handleRect ? pointInRect(point, handleRect) : false;
				const inBounds = pointInRect(point, bounds);
				if (!inBounds && !onHandle) continue;

				if (element !== "badge") {
					nextCursor = onHandle ? "nwse-resize" : "grab";
				} else {
					nextCursor = "grab";
				}
				break;
			}
			setCursor(nextCursor);
			return;
		}

		const start = dragState.startData;
		const deltaX = point.x - dragState.startMouseX;
		const deltaY = point.y - dragState.startMouseY;

		if (dragState.mode === "move") {
			if (dragState.element === "konnectify-logo") {
				scheduleDataUpdate({
					...start,
					logoX: clamp(dragState.startBounds.x + deltaX, 0, CANVAS_SIZE - start.logoWidth),
					logoY: clamp(dragState.startBounds.y + deltaY, 0, CANVAS_SIZE - start.logoHeight),
				});
			}

			if (dragState.element === "badge") {
				scheduleDataUpdate({
					...start,
					badgeX: clamp(dragState.startBounds.x + deltaX, 0, CANVAS_SIZE - 150),
					badgeY: clamp(dragState.startBounds.y + deltaY, 0, CANVAS_SIZE - 42),
				});
			}

			if (dragState.element === "konnectify-icon") {
				const centerX = dragState.startBounds.x + dragState.startBounds.width / 2 + deltaX;
				const centerY = dragState.startBounds.y + dragState.startBounds.height / 2 + deltaY;
				if (typedTemplate === "multi-app") {
					const radius = start.multiKonnectifyIconSize / 2;
					scheduleDataUpdate({
						...start,
						multiKonnectifyIconX: clamp(centerX, radius, CANVAS_SIZE - radius),
						multiKonnectifyIconY: clamp(centerY, radius, CANVAS_SIZE - radius),
					});
				} else {
					const radius = start.singleKonnectifyIconSize / 2;
					scheduleDataUpdate({
						...start,
						singleKonnectifyIconX: clamp(centerX, radius, CANVAS_SIZE - radius),
						singleKonnectifyIconY: clamp(centerY, radius, CANVAS_SIZE - radius),
					});
				}
			}

			if (dragState.element === "app-logo") {
				const centerX = dragState.startBounds.x + dragState.startBounds.width / 2 + deltaX;
				const centerY = dragState.startBounds.y + dragState.startBounds.height / 2 + deltaY;
				const radius = start.appLogoSize / 2;
				scheduleDataUpdate({
					...start,
					appLogoX: clamp(centerX, radius, CANVAS_SIZE - radius),
					appLogoY: clamp(centerY, radius, CANVAS_SIZE - radius),
				});
			}

			if (dragState.element.startsWith("multi-logo-")) {
				const index = Number.parseInt(dragState.element.replace("multi-logo-", ""), 10);
				if (!Number.isNaN(index) && start.appLogos[index]) {
					const logo = start.appLogos[index];
					const size = logo.size ?? start.multiKonnectifyIconSize;
					const centerX = dragState.startBounds.x + dragState.startBounds.width / 2 + deltaX;
					const centerY = dragState.startBounds.y + dragState.startBounds.height / 2 + deltaY;
					const nextLogos = [...start.appLogos];
					nextLogos[index] = {
						...logo,
						x: clamp(centerX, size / 2, CANVAS_SIZE - size / 2),
						y: clamp(centerY, size / 2, CANVAS_SIZE - size / 2),
					};
					scheduleDataUpdate({ ...start, appLogos: nextLogos });
				}
			}

			if (dragState.element === "app-name") {
				scheduleDataUpdate({
					...start,
					appNameX: clamp(start.appNameX + deltaX, 80, CANVAS_SIZE - 80),
					appNameY: clamp(start.appNameY + deltaY, 120, CANVAS_SIZE - 120),
				});
			}

			if (dragState.element === "tagline") {
				scheduleDataUpdate({
					...start,
					taglineX: clamp(start.taglineX + deltaX, 80, CANVAS_SIZE - 80),
					taglineY: clamp(start.taglineY + deltaY, 140, CANVAS_SIZE - 60),
				});
			}

			if (dragState.element === "supporting-text") {
				scheduleDataUpdate({
					...start,
					supportingTextX: clamp(start.supportingTextX + deltaX, 80, CANVAS_SIZE - 80),
					supportingTextY: clamp(start.supportingTextY + deltaY, 120, CANVAS_SIZE - 100),
				});
			}

			if (dragState.element === "cta-text") {
				scheduleDataUpdate({
					...start,
					ctaTextX: clamp(start.ctaTextX + deltaX, 80, CANVAS_SIZE - 80),
					ctaTextY: clamp(start.ctaTextY + deltaY, 140, CANVAS_SIZE - 40),
				});
			}
		}

		if (dragState.mode === "resize") {
			const delta = Math.max(deltaX, deltaY);

			if (dragState.element === "konnectify-logo") {
				const nextWidth = clamp(dragState.startBounds.width + delta, 80, 440);
				const nextHeight = clamp((nextWidth / dragState.startBounds.width) * dragState.startBounds.height, 30, 220);
				scheduleDataUpdate({ ...start, logoWidth: nextWidth, logoHeight: nextHeight });
			}

			if (dragState.element === "app-logo") {
				const nextSize = clamp(dragState.startBounds.width + delta, 80, 420);
				scheduleDataUpdate({ ...start, appLogoSize: nextSize });
			}

			if (dragState.element === "konnectify-icon") {
				const nextSize = clamp(dragState.startBounds.width + delta, 90, 320);
				if (typedTemplate === "multi-app") {
					scheduleDataUpdate({ ...start, multiKonnectifyIconSize: nextSize });
				} else {
					scheduleDataUpdate({ ...start, singleKonnectifyIconSize: nextSize });
				}
			}

			if (dragState.element.startsWith("multi-logo-")) {
				const index = Number.parseInt(dragState.element.replace("multi-logo-", ""), 10);
				if (!Number.isNaN(index) && start.appLogos[index]) {
					const logo = start.appLogos[index];
					const nextSize = clamp(dragState.startBounds.width + delta, 70, 240);
					const nextLogos = [...start.appLogos];
					nextLogos[index] = { ...logo, size: nextSize };
					scheduleDataUpdate({ ...start, appLogos: nextLogos });
				}
			}

			if (dragState.element === "app-name") {
				const nextFont = clamp(start.appNameFontSize + Math.round(delta / 4), 24, 120);
				scheduleDataUpdate({ ...start, appNameFontSize: nextFont });
			}

			if (dragState.element === "tagline") {
				const nextFont = clamp(start.taglineFontSize + Math.round(delta / 5), 16, 72);
				scheduleDataUpdate({ ...start, taglineFontSize: nextFont });
			}

			if (dragState.element === "supporting-text") {
				const nextFont = clamp(start.supportingTextFontSize + Math.round(delta / 6), 18, 68);
				scheduleDataUpdate({ ...start, supportingTextFontSize: nextFont });
			}

			if (dragState.element === "cta-text") {
				const nextFont = clamp(start.ctaTextFontSize + Math.round(delta / 5), 20, 84);
				scheduleDataUpdate({ ...start, ctaTextFontSize: nextFont });
			}
		}
	};

	const handleMouseUp = () => {
		dragStateRef.current = null;
		setCursor("default");
	};

	return (
		<Card className="bg-white shadow-xl overflow-hidden">
			<div className="bg-slate-100 p-6 sm:p-8 flex items-center justify-center" style={{ minHeight: "560px" }}>
				<canvas
					id="post-canvas"
					ref={canvasRef}
					onMouseDown={handleMouseDown}
					onMouseMove={handleMouseMove}
					onMouseUp={handleMouseUp}
					onMouseLeave={handleMouseUp}
					className="w-full max-w-[680px] bg-white shadow-lg rounded"
					style={{ cursor }}
				/>
			</div>
			<p className="text-xs text-slate-500 p-4 text-center">
				Select elements, drag to move, and use the bottom-right handle to resize
			</p>
		</Card>
	);
}
