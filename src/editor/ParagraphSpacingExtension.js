import { Extension } from '@tiptap/core';

const PARAGRAPH_TYPES = new Set(['paragraph', 'heading']);

export const ParagraphSpacingExtension = Extension.create({
  name: 'paragraphSpacing',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          paragraphSpacing: {
            default: 0,
            parseHTML: (element) => {
              const saved = element.getAttribute('data-paragraph-spacing');
              if (saved != null) return Number.parseFloat(saved) || 0;
              return Number.parseFloat(element.style.marginBottom) || 0;
            },
            renderHTML: ({ paragraphSpacing }) => ({
              'data-paragraph-spacing': paragraphSpacing || 0,
              style: `margin-bottom: ${paragraphSpacing || 0}px`,
            }),
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setParagraphSpacing:
        (spacing) =>
        ({ tr, state, dispatch }) => {
          const value = Math.max(0, Math.min(200, Number(spacing) || 0));
          const { from, to, empty, $from } = state.selection;
          let changed = false;

          const updateNode = (node, position) => {
            if (!PARAGRAPH_TYPES.has(node.type.name)) return;
            tr.setNodeMarkup(position, undefined, {
              ...node.attrs,
              paragraphSpacing: value,
            });
            changed = true;
          };

          if (empty) {
            const depth = $from.depth;
            const node = $from.node(depth);
            if (PARAGRAPH_TYPES.has(node.type.name)) {
              updateNode(node, $from.before(depth));
            }
          } else {
            state.doc.nodesBetween(from, to, updateNode);
          }

          if (changed && dispatch) dispatch(tr);
          return changed;
        },
    };
  },
});
