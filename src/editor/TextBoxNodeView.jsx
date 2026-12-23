import React from 'react';
import { NodeViewContent, NodeViewWrapper } from '@tiptap/react';

const HANDLES = [
  ['nw', 'top-0 left-0 -translate-x-1/2 -translate-y-1/2'],
  ['n', 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2'],
  ['ne', 'top-0 right-0 translate-x-1/2 -translate-y-1/2'],
  ['e', 'top-1/2 right-0 translate-x-1/2 -translate-y-1/2'],
  ['se', 'bottom-0 right-0 translate-x-1/2 translate-y-1/2'],
  ['s', 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2'],
  ['sw', 'bottom-0 left-0 -translate-x-1/2 translate-y-1/2'],
  ['w', 'top-1/2 left-0 -translate-x-1/2 -translate-y-1/2'],
];

const CURSORS = {
  n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize',
  nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize',
};

export default function TextBoxNodeView({ node, selected, updateAttributes }) {
  const size = { width: node.attrs.width || 420, height: node.attrs.height || 100 };

  const startResize = (event, handle) => {
    event.preventDefault();
    event.stopPropagation();
    const start = {
      x: event.clientX,
      y: event.clientY,
      width: size.width,
      height: size.height,
    };

    const move = (moveEvent) => {
      const dx = moveEvent.clientX - start.x;
      const dy = moveEvent.clientY - start.y;
      const west = handle.includes('w');
      const north = handle.includes('n');
      const width = Math.max(120, Math.min(1600, start.width + (west ? -dx : handle.includes('e') ? dx : 0)));
      const height = Math.max(64, Math.min(1200, start.height + (north ? -dy : handle.includes('s') ? dy : 0)));
      updateAttributes({ width, height });
    };

    const end = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end, { once: true });
    window.addEventListener('pointercancel', end, { once: true });
  };

  return (
    <NodeViewWrapper
      as="div"
      data-text-box="true"
      draggable={selected}
      className={`notiva-text-box relative ${selected ? 'is-selected' : ''}`}
      style={{ width: `min(${size.width}px, 100%)`, height: size.height }}
    >
      {selected && (
        <span
          className="notiva-text-box-move-handle"
          draggable
          data-drag-handle="true"
          contentEditable={false}
          title="Drag to move this text box"
          aria-label="Drag to move text box"
        >
          ⋮⋮
        </span>
      )}
      <NodeViewContent className="notiva-text-box-content" />
      {selected && HANDLES.map(([handle, position]) => (
        <span
          key={handle}
          role="presentation"
          className={`notiva-text-box-handle absolute ${position}`}
          style={{ cursor: CURSORS[handle] }}
          onPointerDown={(event) => startResize(event, handle)}
        />
      ))}
    </NodeViewWrapper>
  );
}
