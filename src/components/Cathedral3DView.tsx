import { ModelLoadingFallback } from "./ModelLoadingFallback"
import * as React from "react"
import { Suspense, useMemo, useImperativeHandle, forwardRef, useEffect, useRef, useState } from "react"
import { Canvas, useThree } from "@react-three/fiber"
import { OrbitControls, ContactShadows } from "@react-three/drei"
import { OptionalStudioEnvironment } from "./OptionalStudioEnvironment"
import * as THREE from "three"
import { WOOD_COLORS, useWoodTexture } from "@/lib/wood-textures"
import { splitFinish } from "@/lib/finish"
import { PhotoCanvasCapture, type PhotoCapture, type PhotoCaptureOptions } from "./PhotoCanvasCapture"

import { moduleStarts, resolveRowInsets, type LayoutMode } from "@/lib/row-layout"

export interface Cathedral3DViewRef {
  captureImage: (options?: PhotoCaptureOptions) => Promise<string>
}

interface Cathedral3DViewProps {
  W: number; H: number; H1: number
  direction: string
  rows: Array<{ yPosition: number; availableWidth: number; shelves: { height: number; depth: number }[] }>
  modulesPerRow: Array<Array<{ width: number }>>
  layout?: LayoutMode | undefined
  finish: string; isMobile?: boolean; hideTooltip?: boolean; fillContainer?: boolean
}

const getWoodColor = (finish: string): string => WOOD_COLORS[finish] || WOOD_COLORS.Oak

function WoodMaterial({ finish, isFrame = false, size, seed = 0 }: { finish: string; isFrame?: boolean; size?: { w?: number; h?: number; d?: number }; seed?: number }) {
  const tex = useWoodTexture(finish, size || {}, seed)
  if (!tex) {
    return <meshStandardMaterial key={finish} color={getWoodColor(finish)} roughness={isFrame ? 0.7 : 0.8} metalness={0.0} side={THREE.DoubleSide} envMapIntensity={0.3} />
  }
  return <meshStandardMaterial key={finish} map={tex} roughness={isFrame ? 0.6 : 0.7} metalness={0.0} side={THREE.DoubleSide} envMapIntensity={0.3} />
}

function Board({ position, width, depth, finish, zOffset = 0, frameFinish }: {
  position: [number, number, number]; width: number; depth: number; finish: string; zOffset?: number; frameFinish?: string
}) {
  const thickness = 0.75
  const strip = 0.5
  const stripHeight = 0.75
  // Same raised front-and-ends baguette as the straight bookshelf.
  const hasBaguetes = !!frameFinish
  const boardWidth = hasBaguetes ? width - strip * 2 : width
  const boardDepth = hasBaguetes ? depth - strip : depth
  const boardZ = hasBaguetes ? -strip / 2 : 0
  const geometry = useMemo(() => new THREE.BoxGeometry(boardWidth, thickness, boardDepth), [boardWidth, boardDepth])
  return (
    <group>
      <mesh position={[position[0], position[1] + thickness / 2, position[2] + zOffset + boardZ]} castShadow receiveShadow geometry={geometry}>
        <WoodMaterial finish={finish} />
      </mesh>
      {hasBaguetes && frameFinish && (
        <>
          <mesh position={[position[0], position[1] + thickness, position[2] + zOffset + depth / 2 - strip / 2]} castShadow receiveShadow>
            <boxGeometry args={[width, stripHeight, strip]} />
            <WoodMaterial finish={frameFinish} isFrame />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[position[0] + side * (width / 2 - strip / 2), position[1] + thickness, position[2] + zOffset + boardZ]} castShadow receiveShadow>
              <boxGeometry args={[strip, stripHeight, boardDepth]} />
              <WoodMaterial finish={frameFinish} isFrame />
            </mesh>
          ))}
        </>
      )}
    </group>
  )
}

function Baguete({ position, height, finish, zOffset = 0 }: {
  position: [number, number, number]; height: number; finish: string; zOffset?: number
}) {
  return (
    <mesh position={[position[0], position[1], position[2] + zOffset]} castShadow receiveShadow>
      <boxGeometry args={[0.75, height, 0.5]} />
      <WoodMaterial finish={finish} isFrame />
    </mesh>
  )
}

function ModuleBox({ position, width, height, depth, internalFinish, frameFinish, backFinish, zOffset = 0 }: {
  position: [number, number, number]; width: number; height: number; depth: number
  internalFinish: string; frameFinish: string; backFinish?: string; zOffset?: number
}) {
  const sideThickness = 0.75
  const backThickness = 0.75
  const bagueteHeight = height + 0.625
  const bagueteOffset = -0.3125
  const sideZ = -depth / 2
  const backZ = -depth - backThickness / 2

  return (
    <group position={position}>
      <mesh position={[-width / 2 + sideThickness / 2, height / 2, sideZ + zOffset]} castShadow receiveShadow>
        <boxGeometry args={[sideThickness, height, depth]} />
        <WoodMaterial finish={internalFinish} />
      </mesh>
      <mesh position={[width / 2 - sideThickness / 2, height / 2, sideZ + zOffset]} castShadow receiveShadow>
        <boxGeometry args={[sideThickness, height, depth]} />
        <WoodMaterial finish={internalFinish} />
      </mesh>
      <mesh position={[0, height / 2 + bagueteOffset, backZ + zOffset]} castShadow receiveShadow>
        <boxGeometry args={[width - sideThickness * 2, bagueteHeight, backThickness]} />
        <WoodMaterial finish={backFinish ?? internalFinish} />
      </mesh>
      <Baguete position={[-width / 2 + sideThickness / 2, bagueteHeight / 2 + bagueteOffset, 0]} height={bagueteHeight} finish={frameFinish} zOffset={zOffset} />
      <Baguete position={[width / 2 - sideThickness / 2, bagueteHeight / 2 + bagueteOffset, 0]} height={bagueteHeight} finish={frameFinish} zOffset={zOffset} />
    </group>
  )
}

function CathedralShelf3D({ rows, modulesPerRow, maxWidth, internalFinish, frameFinish, backFinish, direction, layout = "even" }: {
  layout?: LayoutMode | undefined
  rows: Cathedral3DViewProps["rows"]; modulesPerRow: Cathedral3DViewProps["modulesPerRow"]
  maxWidth: number; internalFinish: string; frameFinish: string; backFinish: string; direction: string
}) {
  const maxDepth = Math.max(...rows.flatMap(r => r.shelves.map(s => s.depth)), 7)

  const elements = useMemo(() => {
    const els: React.ReactElement[] = []

    rows.forEach((row, rowIndex) => {
      const shelf = row.shelves[0]
      if (!shelf) return
      const rowWidth = row.availableWidth
      const zOffset = -(maxDepth - shelf.depth)

      let xOffset = 0
      if (direction === "left") {
        xOffset = (maxWidth - rowWidth) / 2
      } else if (direction === "right") {
        xOffset = -(maxWidth - rowWidth) / 2
      }

      els.push(
      <Board
          key={`board-bottom-${rowIndex}`}
          position={[xOffset, row.yPosition, -shelf.depth / 2]}
          width={rowWidth}
          depth={shelf.depth}
          finish={internalFinish}
          zOffset={zOffset}
          frameFinish={frameFinish}
        />
      )

      const topY = row.yPosition + shelf.height + 0.75
      els.push(
        <Board
          key={`board-top-${rowIndex}`}
          position={[xOffset, topY, -shelf.depth / 2]}
          width={rowWidth}
          depth={shelf.depth}
          finish={internalFinish}
          zOffset={zOffset}
          frameFinish={frameFinish}
        />
      )

      const rowModules = modulesPerRow[rowIndex] || []
      // Stepped-in rows start 3" in from each end of their own board.
      const rowWidths = rowModules.map((m) => m.width)
      const starts = moduleStarts(rowWidth, rowWidths, resolveRowInsets(rowWidth, rowWidths, rowIndex, layout))
      rowModules.forEach((mod, modIndex) => {
        const mx = -rowWidth / 2 + xOffset + (starts[modIndex] ?? 0)
        els.push(
          <ModuleBox
            key={`module-${rowIndex}-${modIndex}`}
            position={[mx + mod.width / 2, row.yPosition + 0.75, 0]}
            width={mod.width}
            height={shelf.height}
            depth={shelf.depth}
            internalFinish={internalFinish}
            frameFinish={frameFinish}
            backFinish={backFinish}
            zOffset={zOffset}
          />
        )
      })
    })

    return els
  }, [rows, modulesPerRow, maxWidth, maxDepth, internalFinish, frameFinish, backFinish, direction, layout])

  return <group>{elements}</group>
}

function CameraController({ width, totalHeight, maxDepth, isMobile, resetKey }: {
  width: number; totalHeight: number; maxDepth: number; isMobile?: boolean; resetKey: number
}) {
  const { camera, controls, size } = useThree()
  const controlsRef = useRef(controls)
  useEffect(() => { controlsRef.current = controls }, [controls])

  useEffect(() => {
    const fov = 60
    const fovRadians = (fov * Math.PI) / 180
    const aspectRatio = size.width / Math.max(size.height, 1)

    const distanceForWidth = width / 2 / Math.tan(fovRadians / 2) / aspectRatio
    const distanceForHeight = totalHeight / 2 / Math.tan(fovRadians / 2)
    const distanceForDepth = maxDepth * 2.5

    const paddingMultiplier = isMobile ? 1.6 : 1.8
    const optimalDistance = Math.max(distanceForWidth, distanceForHeight, distanceForDepth) * paddingMultiplier

    const targetYOffset = 0
    const targetPosition = new THREE.Vector3(0, totalHeight * 0.5 + targetYOffset, optimalDistance)
    const lookAt = new THREE.Vector3(0, totalHeight / 2 + targetYOffset, 0)
    const startPos = camera.position.clone()
    const duration = 600
    const startTime = Date.now()

    const animate = () => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      camera.position.lerpVectors(startPos, targetPosition, eased)
      if (controlsRef.current && "target" in controlsRef.current) {
        const oc = controlsRef.current as any
        oc.target.set(lookAt.x, lookAt.y, lookAt.z)
        oc.update()
      }
      if (progress < 1) requestAnimationFrame(animate)
    }

    animate()
  }, [resetKey, camera, isMobile, width, totalHeight, maxDepth])

  return null
}

export const Cathedral3DView = forwardRef<Cathedral3DViewRef, Cathedral3DViewProps>(
  function Cathedral3DView({ W, H, H1, direction, rows, modulesPerRow, layout, finish, isMobile, hideTooltip, fillContainer }, ref) {
    const { internalFinish, frameFinish, backFinish } = splitFinish(finish)
    const [resetCount, setResetCount] = useState(0)

    useEffect(() => {
      const timers = [200, 600, 1200, 2000].map((d) => setTimeout(() => setResetCount((c) => c + 1), d))
      return () => timers.forEach(clearTimeout)
    }, [])

    const captureFunction = useRef<PhotoCapture | null>(null)
    useImperativeHandle(ref, () => ({
      captureImage: async (options) => {
        if (captureFunction.current) return await captureFunction.current(options)
        throw new Error("Canvas not ready")
      },
    }))

    const totalHeight = rows.length > 0
      ? rows[rows.length - 1].yPosition + (rows[rows.length - 1].shelves[0]?.height || 14) + 1.5
      : H1
    const maxDepth = Math.max(...rows.flatMap(r => r.shelves.map(s => s.depth)), 7)
    const cameraDistance = Math.max(W * 1.2, totalHeight * 1.2, maxDepth * 5)

    return (
      <div className={
        fillContainer
          ? "relative w-full h-full overflow-hidden bg-transparent"
          : `relative w-full overflow-hidden rounded-lg border-2 border-border bg-gradient-to-b from-secondary to-muted ${isMobile ? "h-[35vh]" : "min-h-[500px] aspect-[4/3]"}`
      }>
        <Canvas
          camera={{ position: [0, totalHeight * 0.5, cameraDistance], fov: 60 }}
          shadows
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0, preserveDrawingBuffer: true }}
        >
          <Suspense fallback={<ModelLoadingFallback />}>
            <PhotoCanvasCapture onReady={(fn) => { captureFunction.current = fn }} />
            <CameraController width={W} totalHeight={totalHeight} maxDepth={maxDepth} isMobile={isMobile} resetKey={resetCount} />

            <ambientLight intensity={0.6} />
            <directionalLight position={[15, 20, 10]} intensity={1.2} castShadow shadow-mapSize-width={4096} shadow-mapSize-height={4096} shadow-bias={-0.00001} shadow-camera-left={-W} shadow-camera-right={W} shadow-camera-top={totalHeight} shadow-camera-bottom={-5} />
            <directionalLight position={[-10, 10, -8]} intensity={0.4} />
            <pointLight position={[0, totalHeight * 0.7, maxDepth * 1.5]} intensity={0.8} distance={maxDepth * 4} />
            <pointLight position={[0, totalHeight * 0.5, -maxDepth * 0.3]} intensity={0.7} distance={maxDepth * 3} />

            <group name="photo-furniture" position={[0, totalHeight * 0.16, 0]}>
              <CathedralShelf3D
                rows={rows}
                modulesPerRow={modulesPerRow}
                layout={layout}
                maxWidth={W}
                internalFinish={internalFinish}
                frameFinish={frameFinish}
                backFinish={backFinish}
                direction={direction}
              />
            </group>

            <OptionalStudioEnvironment />
            <ContactShadows position={[0, -0.1, 0]} opacity={0.3} scale={W * 1.8} blur={2.8} far={totalHeight * 1.5} resolution={1024} />
            <OrbitControls enableZoom enablePan enableRotate minDistance={20} maxDistance={200} target={[0, totalHeight / 2, 0]} enableDamping dampingFactor={0.05} rotateSpeed={0.5} zoomSpeed={0.5} />
          </Suspense>
        </Canvas>

        {!hideTooltip && (
          <div className="absolute bottom-4 left-4 bg-foreground/70 text-primary-foreground px-3 py-2 rounded-md text-xs">
            Click and drag to rotate • Right-click to pan
          </div>
        )}
      </div>
    )
  }
)
