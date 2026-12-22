import type { ReactNode } from 'react';
import { ui } from './colors.ts';
import { Icon } from './controls.tsx';

/** Enough to look real while leaving room for the controls below them. */
const MAX_FILES = 10;
const ANSI = ['Black', 'Red', 'Green', 'Yellow', 'Blue', 'Magenta', 'Cyan', 'White'];

interface Props {
  fileName: string;
  fileNames: string[];
  children: ReactNode;
}

/** A static sketch of the VS Code window that covers the most visible UI colors. */
export function WorkbenchPreview({ fileName, fileNames, children }: Props) {
  const otherFiles = fileNames.filter((name) => name !== fileName);
  return (
    <div className="workbench">
      <div className="title-bar" {...ui({ bg: 'titleBar.activeBackground', fg: 'titleBar.activeForeground' })}>
        <span className="command-center" {...ui({ border: 'commandCenter.border' })}><Icon name="search" /> test_files</span>
      </div>
      <div className="activity-bar" {...ui({ bg: 'activityBar.background' })}>
        <span {...ui({ fg: 'activityBar.foreground', bg: 'activityBar.activeBackground', border: 'activityBar.activeBorder' })}><Icon name="files" /></span>
        <span {...ui({ fg: 'activityBar.inactiveForeground' })}><Icon name="search" /></span>
        <span {...ui({ fg: 'activityBar.inactiveForeground' })}>
          <Icon name="source-control" />
          <span className="badge" {...ui({ bg: 'activityBarBadge.background', fg: 'activityBarBadge.foreground' })}>3</span>
        </span>
        <span {...ui({ fg: 'activityBar.inactiveForeground' })}><Icon name="debug-alt" /></span>
        <span {...ui({ fg: 'activityBar.inactiveForeground' })}><Icon name="extensions" /></span>
      </div>
      <SideBar fileName={fileName} otherFiles={otherFiles} />
      <div className="editor-group">
        <div className="tabs" {...ui({ bg: 'editorGroupHeader.tabsBackground' })}>
          <span className="tab active" {...ui({ bg: 'tab.activeBackground', fg: 'tab.activeForeground', border: 'tab.activeBorderTop' })}>{fileName} <Icon name="close" /></span>
          <span className="tab" {...ui({ bg: 'tab.inactiveBackground', fg: 'tab.inactiveForeground', border: 'tab.border' })}>{otherFiles[0]}</span>
        </div>
        <div className="breadcrumb" {...ui({ bg: 'editor.background', fg: 'breadcrumb.foreground' })}>
          test_files <Icon name="chevron-right" /> <span {...ui({ fg: 'breadcrumb.focusForeground' })}>{fileName}</span>
        </div>
        {children}
        <Panel />
      </div>
      <div className="status-bar" {...ui({ bg: 'statusBar.background', fg: 'statusBar.foreground', border: 'statusBar.border' })}>
        <span {...ui({ bg: 'statusBarItem.remoteBackground', fg: 'statusBarItem.remoteForeground' })}><Icon name="remote" /> Remote</span>
        <span><Icon name="git-branch" /> main</span>
        <span><Icon name="error" /> 0 <Icon name="warning" /> 2</span>
        <span {...ui({ bg: 'statusBar.debuggingBackground', fg: 'statusBar.debuggingForeground' })}>Debugging</span>
      </div>
    </div>
  );
}

function SideBar({ fileName, otherFiles }: { fileName: string; otherFiles: string[] }) {
  const rows = [
    { ...ui({ bg: 'list.inactiveSelectionBackground', fg: 'list.inactiveSelectionForeground' }), note: '' },
    { ...ui({ bg: 'list.activeSelectionBackground', fg: 'list.activeSelectionForeground' }), note: 'selected' },
    { ...ui({ bg: 'list.hoverBackground', fg: 'list.hoverForeground' }), note: 'hover' },
    { ...ui({ fg: 'gitDecoration.modifiedResourceForeground' }), note: 'M' },
    { ...ui({ fg: 'gitDecoration.untrackedResourceForeground' }), note: 'U' },
    { ...ui({ fg: 'gitDecoration.deletedResourceForeground' }), note: 'D' },
  ];
  return (
    <div className="side-bar" {...ui({ bg: 'sideBar.background', fg: 'sideBar.foreground', border: 'sideBar.border' })}>
      <div className="side-bar-title" {...ui({ fg: 'sideBarTitle.foreground' })}>EXPLORER</div>
      <div className="side-bar-section" {...ui({ bg: 'sideBarSectionHeader.background', fg: 'sideBarSectionHeader.foreground' })}><Icon name="chevron-down" /> TEST_FILES</div>
      {[fileName, ...otherFiles].slice(0, MAX_FILES).map((name, i) => {
        const { note, ...props } = rows[i] ?? { note: '' };
        return <div key={name} className="file" {...props}><Icon name="file" /> <span>{name}</span><small>{note}</small></div>;
      })}
      <div className="side-bar-controls">
        <span className="field" {...ui({ bg: 'input.background', fg: 'input.foreground', border: 'input.border' })}>Input</span>
        <span className="field" {...ui({ bg: 'button.background', fg: 'button.foreground' })}>Button</span>
        <span className="field" {...ui({ bg: 'badge.background', fg: 'badge.foreground' })}>Badge</span>
        <span {...ui({ fg: 'textLink.foreground' })}>Link</span>
      </div>
    </div>
  );
}

function Panel() {
  return (
    <div className="panel" {...ui({ bg: 'panel.background', fg: 'foreground', border: 'panel.border' })}>
      <div>
        <div className="panel-title">
          <span {...ui({ fg: 'panelTitle.activeForeground' })}>TERMINAL</span>
          <span {...ui({ fg: 'panelTitle.inactiveForeground' })}>PROBLEMS</span>
        </div>
        {['ansi', 'ansiBright'].map((prefix) => (
          <div key={prefix} className="samples">
            {ANSI.map((name) => <span key={name} {...ui({ fg: `terminal.${prefix}${name}` })}>{name}</span>)}
          </div>
        ))}
      </div>
      <div>
        <div className="panel-title"><span>EDITOR STATES</span></div>
        <div className="samples">
          <span {...ui({ bg: 'editor.selectionBackground' })}>selection</span>
          <span {...ui({ bg: 'editor.selectionHighlightBackground' })}>same text</span>
          <span className="bordered" {...ui({ bg: 'editor.findMatchBackground', border: 'editor.findMatchBorder' })}>match</span>
          <span className="bordered" {...ui({ bg: 'editor.findMatchHighlightBackground', border: 'editor.findMatchHighlightBorder' })}>other match</span>
          <span className="bordered" {...ui({ bg: 'editor.wordHighlightBackground', border: 'editor.wordHighlightBorder' })}>word</span>
          <span className="bordered" {...ui({ bg: 'editorBracketMatch.background', border: 'editorBracketMatch.border' })}>{'{ }'}</span>
        </div>
        <div className="samples">
          <span {...ui({ bg: 'diffEditor.insertedTextBackground' })}>+ inserted</span>
          <span {...ui({ bg: 'diffEditor.removedTextBackground' })}>- removed</span>
          <span {...ui({ fg: 'editorError.foreground' })}><Icon name="error" /> error</span>
          <span {...ui({ fg: 'editorWarning.foreground' })}><Icon name="warning" /> warning</span>
          <span {...ui({ fg: 'editorInfo.foreground' })}><Icon name="info" /> info</span>
          <span className="bordered" {...ui({ bg: 'editorSuggestWidget.background', fg: 'editorSuggestWidget.foreground', border: 'editorSuggestWidget.border' })}>suggestion</span>
          <span {...ui({ bg: 'editorSuggestWidget.selectedBackground', fg: 'editorSuggestWidget.highlightForeground' })}>selected</span>
        </div>
      </div>
    </div>
  );
}
