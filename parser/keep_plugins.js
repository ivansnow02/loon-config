/*
 * Loon Config Parser
 *
 * 用途：
 * 机场完整配置更新后，自动保留我的自定义插件。
 *
 * 行为：
 * 1. 仅处理完整配置资源（$resourceType === 0）
 * 2. 保留机场原有 [Plugin] 内容
 * 3. 自动追加我的插件
 * 4. 如果机场已经存在相同插件 URL，则以这里的配置覆盖
 * 5. 不存在 [Plugin] 时自动创建
 */

const MY_PLUGINS = [
  "https://kelee.one/Tool/Loon/Lpx/Google.lpx, enabled=true",
  "https://kelee.one/Tool/Loon/Lpx/Auto_Join_TF.lpx, policy=PROXY, enabled=false",
  "https://kelee.one/Tool/Loon/Lpx/Weixin_external_links_unlock.lpx, enabled=false",
  "https://kelee.one/Tool/Loon/Lpx/Remove_ads_by_keli.lpx, enabled=true",
  "https://kelee.one/Tool/Loon/Lpx/YouTube_remove_ads.lpx, enabled=true",
  "https://kelee.one/Tool/Loon/Lpx/Bilibili_remove_ads.lpx, policy=DIRECT, enabled=true",
  "https://kelee.one/Tool/Loon/Lpx/BaiduNetDisk_remove_ads.lpx, enabled=true",
  "https://kelee.one/Tool/Loon/Lpx/Reddit_remove_ads.lpx, enabled=true",
  "https://kelee.one/Tool/Loon/Lpx/AppleWeatherEnhancer.lpx, enabled=true",
  "https://kelee.one/Tool/Loon/Lpx/Block_HTTPDNS.lpx, pin=true, enabled=true",
  "https://kelee.one/Tool/Loon/Lpx/BlockAdvertisers.lpx, pin=true, enabled=true",
  "https://kelee.one/Tool/Loon/Lpx/QuickSearch.lpx, enabled=false",
  "https://kelee.one/Tool/Loon/Lpx/Prevent_DNS_Leaks.lpx, policy=PROXY, enabled=false",
  "https://kelee.one/Tool/Loon/Lpx/Node_detection_tool.lpx, enabled=true",
  "https://kelee.one/Tool/Loon/Lpx/TestFlightRegionUnlock.lpx, policy=DIRECT, enabled=false",
  "https://kelee.one/Tool/Loon/Lpx/BoxJs.lpx, policy=PROXY, enabled=true",
  "https://kelee.one/Tool/Loon/Lpx/Sub-Store.lpx, policy=PROXY, enabled=true",
  "https://kelee.one/Tool/Loon/Lpx/Script-Hub.lpx, policy=PROXY, enabled=true"
];

function pluginUrl(line) {
  const text = String(line || "").trim();

  if (!/^https?:\/\//i.test(text)) {
    return null;
  }

  return text.split(",")[0].trim();
}

const RESOURCE_PARSER_LINE =
  "resource-parser = https://raw.githubusercontent.com/ivansnow02/loon-config/main/parser/keep_plugins.js";

function ensureResourceParser(lines) {
  let generalStart = lines.findIndex(
    line => /^\s*\[General\]\s*$/i.test(line)
  );

  if (generalStart === -1) {
    while (
      lines.length &&
      lines[lines.length - 1].trim() === ""
    ) {
      lines.pop();
    }

    lines.push(
      "",
      "[General]",
      RESOURCE_PARSER_LINE
    );

    return;
  }

  let generalEnd = lines.length;

  for (
    let i = generalStart + 1;
    i < lines.length;
    i++
  ) {
    if (/^\s*\[[^\]]+\]\s*$/.test(lines[i])) {
      generalEnd = i;
      break;
    }
  }

  let resourceParserFound = false;

  for (
    let i = generalStart + 1;
    i < generalEnd;
    i++
  ) {
    if (/^\s*resource-parser\s*=/i.test(lines[i])) {
      lines[i] = RESOURCE_PARSER_LINE;
      resourceParserFound = true;
    }
  }

  if (!resourceParserFound) {
    lines.splice(
      generalEnd,
      0,
      RESOURCE_PARSER_LINE
    );
  }
}

if (Number($resourceType) !== 0) {
  $done($resource);
} else {
  let config = String($resource || "");

  const eol = config.includes("\r\n") ? "\r\n" : "\n";

  let lines = config.split(/\r?\n/);

  ensureResourceParser(lines);

  let pluginStart = lines.findIndex(
    line => /^\s*\[Plugin\]\s*$/i.test(line)
  );

  if (pluginStart === -1) {
    /*
     * 原配置不存在 [Plugin]
     * 直接在配置末尾创建。
     */

    while (
      lines.length &&
      lines[lines.length - 1].trim() === ""
    ) {
      lines.pop();
    }

    lines.push(
      "",
      "[Plugin]",
      ...MY_PLUGINS
    );
  } else {
    /*
     * 找到 [Plugin] 后面的下一个配置 Section。
     */

    let pluginEnd = lines.length;

    for (
      let i = pluginStart + 1;
      i < lines.length;
      i++
    ) {
      if (/^\s*\[[^\]]+\]\s*$/.test(lines[i])) {
        pluginEnd = i;
        break;
      }
    }

    /*
     * 收集机场配置中已经存在的插件 URL。
     */

    const existingPlugins = new Map();

    for (
      let i = pluginStart + 1;
      i < pluginEnd;
      i++
    ) {
      const url = pluginUrl(lines[i]);

      if (url) {
        existingPlugins.set(url, i);
      }
    }

    /*
     * 如果 URL 已存在：
     * 用我的插件配置替换机场配置。
     *
     * 如果不存在：
     * 添加到 [Plugin] 末尾。
     */

    const additions = [];

    for (const plugin of MY_PLUGINS) {
      const url = pluginUrl(plugin);

      if (!url) {
        continue;
      }

      if (existingPlugins.has(url)) {
        lines[
          existingPlugins.get(url)
        ] = plugin;
      } else {
        additions.push(plugin);
      }
    }

    if (additions.length > 0) {
      lines.splice(
        pluginEnd,
        0,
        ...additions
      );
    }
  }

  $done(lines.join(eol));
}
