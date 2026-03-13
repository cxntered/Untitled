/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { Devs, IS_LINUX, IS_WINDOWS } from "@utils/constants";
import { LazyComponent } from "@utils/lazyReact";
import definePlugin, { OptionType } from "@utils/types";
import { findComponentByCodeLazy } from "@webpack";
import { React } from "@webpack/common";

import managedStyle from "./style.css?managed";
const TopBar = findComponentByCodeLazy('?"BACK_FORWARD_NAVIGATION":') as any;

const Buttons = LazyComponent(() => React.memo(() => {
    const content = TopBar.$$vencordGetWrappedComponent().type();
    if (!content) return null; // it returns null if something is fullscreen
    const topbarData = content
        .props.children({}) // something with focus
        .props.children("") // a class name
        .props;
    return topbarData.trailing;
}));

const Controls = () => {
    const { WindowControls } = Vencord.Plugins.plugins.Untitled as any;
    return WindowControls ? <WindowControls showDivider={true} windowKey={undefined} /> : null;
};

const settings = definePluginSettings({
    moveWindowControls: {
        type: OptionType.BOOLEAN,
        description: "Move window controls next to search",
        default: true,
        restartNeeded: true,
        hidden: !IS_WINDOWS && !IS_LINUX,
        target: "DESKTOP",
    },
    makeWindowDraggable: {
        type: OptionType.BOOLEAN,
        description: "Make the window draggable from the top",
        default: true,
        restartNeeded: true,
        hidden: !IS_WINDOWS && !IS_LINUX,
        target: "DESKTOP",
    }
});

export default definePlugin({
    name: "Untitled",
    description: "Removes the titlebar",
    authors: [Devs.Kyuuhachi, { name: "cxntered", id: 638695599893643274n }],

    managedStyle,
    settings,

    patches: [
        {
            // move buttons next to search
            find: "window.DiscordNative.app.getDefaultDoubleClickAction()",
            replacement: {
                match: /\i\.Fragment\b/,
                replace: "$self.PatchButtons",
            },
        },
        {
            find: "refresh-title-bar-small",
            replacement: [
                // assign window controls element to plugin
                {
                    match: /function (\i)\(\i\){let{windowKey:/,
                    replace: "$self.WindowControls=$1;$&",
                    predicate: () => settings.store.moveWindowControls && (IS_WINDOWS || IS_LINUX)
                },
                // create empty bar div to allow dragging
                {
                    match: /\(0,\i.jsxs\)\("div",{className:\i\(\)\(\i.\i,\i\)/,
                    replace: "$&});$&",
                    predicate: () => settings.store.makeWindowDraggable && settings.store.moveWindowControls && (IS_WINDOWS || IS_LINUX)
                },
                // remove bar entirely if window is not draggable
                {
                    match: /(PlatformTypes.LINUX;return)(\(0,\i.jsxs)/,
                    replace: "$1 null;$2",
                    predicate: () => !settings.store.moveWindowControls || !settings.store.makeWindowDraggable || (!IS_WINDOWS && !IS_LINUX)
                }
            ],
        }
    ],

    PatchButtons({ children }) {
        return <>
            {children}
            <ErrorBoundary>
                <Buttons />
                <Controls />
            </ErrorBoundary>
        </>;
    },
});
