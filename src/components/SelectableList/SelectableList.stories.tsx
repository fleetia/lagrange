import type { ReactElement } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { ThemeRoot } from '../../theme/ThemeRoot';
import { SelectableList, SelectableListRow } from './SelectableList';

const meta = {
  title: 'Components/Choice/SelectableList',
  id: 'components-selectablelist',
  component: SelectableList,
  tags: ['autodocs'],
  args: { 'aria-label': 'Book structure' },
  decorators: [
    (Story): ReactElement => (
      <ThemeRoot className="lagrange-story lagrange-story--compact">
        <Story />
      </ThemeRoot>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'A compact single-select listbox. Arrow keys, Home and End move focus; Enter or Space selects. Use selectionFollowsFocus for automatic selection. Rows contain text, with optional baseline-aligned auxiliary values and indentation; use Rule explicitly for group boundaries.',
      },
    },
  },
} satisfies Meta<typeof SelectableList>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {
  args: {
    defaultValue: 'preface',
    children: (
      <>
        <SelectableListRow value="preface" auxiliary="1">
          Preface
        </SelectableListRow>
        <SelectableListRow value="chapter" auxiliary="12">
          Chapter one
        </SelectableListRow>
        <SelectableListRow value="section" indent={1} auxiliary="18">
          A new beginning
        </SelectableListRow>
      </>
    ),
  },
};
export const Variants: Story = {
  args: { ...Default.args, selectionFollowsFocus: true },
};
export const States: Story = {
  args: {
    defaultValue: 'serif',
    children: (
      <>
        <SelectableListRow value="serif" auxiliary="12 fonts">
          Serif collection
        </SelectableListRow>
        <SelectableListRow value="missing" disabled>
          Unavailable collection
        </SelectableListRow>
        <SelectableListRow value="sans" auxiliary="8 fonts">
          Sans collection
        </SelectableListRow>
      </>
    ),
  },
};
export const Accessibility: Story = {
  ...States,
  play: async ({ canvas, userEvent }): Promise<void> => {
    await userEvent.tab();
    await userEvent.keyboard('{End}{Enter}');
    const last = canvas.getByRole('option', {
      name: 'Sans collection 8 fonts',
    });
    await expect(last).toHaveFocus();
    await expect(last).toHaveAttribute('aria-selected', 'true');
  },
};
