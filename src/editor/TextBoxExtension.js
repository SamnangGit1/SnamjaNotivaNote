import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import TextBoxNodeView from './TextBoxNodeView';

export const TextBoxExtension = Node.create({
  name: 'textBox',
  group: 'block',
  content: 'inline*',
  defining: true,
  draggable: true,

  addAttributes() {
    return {
      width: {
        default: 420,
        parseHTML: (element) => Number(element.getAttribute('data-width')) || 420,
        renderHTML: (attributes) => ({ 'data-width': attributes.width }),
      },
      height: {
        default: 100,
        parseHTML: (element) => Number(element.getAttribute('data-height')) || 100,
        renderHTML: (attributes) => ({ 'data-height': attributes.height }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-text-box="true"]' }];
  },

  renderHTML({ HTMLAttributes, node }) {
    const width = Math.max(120, Number(node.attrs.width) || 420);
    const height = Math.max(48, Number(node.attrs.height) || 100);
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-text-box': 'true',
        style: `width: min(${width}px, 100%); min-height: ${height}px`,
      }),
      0,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(TextBoxNodeView);
  },

  addCommands() {
    return {
      insertTextBox:
        (attributes = {}) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: attributes,
          }),
    };
  },
});
