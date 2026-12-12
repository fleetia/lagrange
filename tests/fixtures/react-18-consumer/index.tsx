import { createRef } from 'react';
import {
  Breadcrumb,
  Button,
  ColorField,
  Combobox,
  ContextMenu,
  ContextMenuItem,
  DataGrid,
  DataTable,
  Dialog,
  FormField,
  IconTile,
  NumberField,
  PlacementPicker,
  RadialBreakdownChart,
  RangeField,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Text,
  TextField,
  ThemeRoot,
  type DataGridColumn,
  type DataTableColumn,
  type NumberFieldCommitDetails,
  type NumberFieldCommitErrorDetails,
  type NumberFieldProps,
  type NumberFieldHandle,
  type RadialBreakdownSegment,
} from '@fleetia/lagrange';
import {
  componentVars,
  componentTokens,
  createSelectIndicatorTexture,
  createThemeTokens,
  lagrangeThemeClass,
  primitiveTokens,
  semanticVars,
  semanticTokens,
  themeVars,
  tokens,
} from '@fleetia/lagrange/theme';
import '@fleetia/lagrange/styles.css';

type Row = {
  id: string;
  memo: string;
};

const columns: readonly DataTableColumn<Row>[] = [
  {
    header: 'Memo',
    id: 'memo',
    renderCell: (row) => row.memo,
  },
];

const gridColumns: readonly DataGridColumn<Row>[] = [
  {
    getEditValue: (row) => row.memo,
    header: 'Memo',
    id: 'memo',
    renderCell: (row) => row.memo,
  },
];

const segments: readonly RadialBreakdownSegment[] = [
  { color: '#7f83ba', id: 'cash', label: 'Cash', value: 60 },
  { color: '#62663b', id: 'investments', label: 'Investments', value: 40 },
];

const fixtureTheme = createThemeTokens({
  semantic: {
    color: {
      content: { accent: primitiveTokens.palette.aubergine },
    },
  },
});

const themeContractProbe = [
  tokens.color.paper,
  semanticTokens.color.surface.canvas,
  componentTokens.button.primaryBackground,
  componentVars.button.primaryBackground,
  semanticVars.color.interaction.primary,
  themeVars.semantic.color.content.accent,
  createSelectIndicatorTexture('#4d2d57'),
].join('|');

const numberControls = createRef<NumberFieldHandle>();
const numberInput = createRef<HTMLInputElement>();
const legacyCommit: NonNullable<NumberFieldProps['onCommit']> = (
  _value: number | null,
): void => {};
legacyCommit(12, { reason: 'imperative' });

const commitNumber = (
  _value: number | null,
  _details: NumberFieldCommitDetails,
): void => {};

const legacyCommitWithOption = (
  _value: number | null,
  _silent = false,
): void => {};

export const fixture = (
  <ThemeRoot
    data-theme-accent={fixtureTheme.semantic.color.content.accent}
    data-theme-contract={themeContractProbe}
    themeClassName={lagrangeThemeClass}
  >
    <Text>Lagrange React 18 consumer</Text>
    <Breadcrumb items={[{ href: '/', label: 'Home' }, { label: 'Current' }]} />
    <FormField label="Memo">
      <TextField />
    </FormField>
    <FormField label="Amount">
      <NumberField defaultValue="6500" />
    </FormField>
    <FormField label="Stepped amount">
      <NumberField
        ref={numberInput}
        commitRef={numberControls}
        defaultValue="10.25"
        role="spinbutton"
        stepping
        steppingKeys="arrows"
        step={0.1}
        stepValidation="none"
        onCommit={commitNumber}
        onDraftChange={(_draft: number | null | undefined) => {}}
        onCommitError={(
          _raw: string,
          _message?: string,
          _details?: NumberFieldCommitErrorDetails,
        ) => {}}
      />
    </FormField>
    <FormField label="Fractional amount without a step grid">
      <NumberField
        stepping
        steppingKeys="all"
        role="spinbutton"
        defaultValue="10.25"
        onCommit={(value) => legacyCommitWithOption(value)}
      />
    </FormField>
    <FormField label="Legacy spinbutton without stepping">
      <NumberField
        role="spinbutton"
        defaultValue="12"
        onCommit={legacyCommit}
      />
    </FormField>
    <>
      <Button
        onClick={() => {
          numberControls.current?.commit();
        }}
      >
        Commit number
      </Button>
      <Button
        onClick={() => {
          if (numberControls.current?.hasDraft()) {
            numberControls.current.cancel();
          }
        }}
      >
        Cancel number
      </Button>
    </>
    <Combobox
      aria-label="Category"
      options={[{ label: 'Food', value: 'food' }]}
    />
    <FormField label="Opacity">
      <RangeField defaultValue={50} />
    </FormField>
    <FormField label="Accent">
      <ColorField defaultValue="#4d2d57" />
    </FormField>
    <PlacementPicker label="Placement" />
    <Tabs defaultValue="general">
      <TabList aria-label="Settings">
        <Tab value="general">General</Tab>
        <Tab value="appearance">Appearance</Tab>
      </TabList>
      <TabPanel value="general">General settings</TabPanel>
      <TabPanel value="appearance">Appearance settings</TabPanel>
    </Tabs>
    <Dialog isOpen={false} onOpenChange={() => undefined} title="Settings">
      Dialog content
    </Dialog>
    <ContextMenu
      anchorPoint={{ x: 0, y: 0 }}
      isOpen={false}
      label="Actions"
      onOpenChange={() => undefined}
    >
      <ContextMenuItem>Open</ContextMenuItem>
    </ContextMenu>
    <Button>Save</Button>
    <IconTile
      data-testid="react-18-icon-tile"
      icon={<span aria-hidden="true">☆</span>}
      iconSize={32}
      label="자료 모아보기"
      labelProps={{ className: 'consumer-label', title: '자료 모아보기' }}
      layout="vertical"
    />
    <DataTable
      columns={columns}
      getRowKey={(row) => row.id}
      rows={[{ id: 'row-1', memo: 'Verified' }]}
    />
    <DataGrid
      aria-label="Editable records"
      columns={gridColumns}
      getRowKey={(row) => row.id}
      rows={[{ id: 'row-1', memo: 'Verified' }]}
    />
    <RadialBreakdownChart segments={segments} title="Assets" />
  </ThemeRoot>
);
