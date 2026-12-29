// src/client.tsx
import { createElement } from "react";
import { AgentFiles, useChatProject, whileZoneVisible } from "@timon/system";

// src/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  widget: {
    title: "Dateien",
    description: "Dateien im Arbeitsordner des Projekts durchsuchen und bearbeiten."
  }
};

// locales/en.json
var en_default = {
  widget: {
    title: "Files",
    description: "Browse and edit the files of the project's working folder."
  }
};

// locales/es.json
var es_default = {
  widget: {
    title: "Archivos",
    description: "Explora y edita los archivos de la carpeta de trabajo del proyecto."
  }
};

// locales/fr.json
var fr_default = {
  widget: {
    title: "Fichiers",
    description: "Parcourir et modifier les fichiers du dossier de travail du projet."
  }
};

// locales/it.json
var it_default = {
  widget: {
    title: "File",
    description: "Sfoglia e modifica i file della cartella di lavoro del progetto."
  }
};

// locales/ja.json
var ja_default = {
  widget: {
    title: "ファイル",
    description: "プロジェクトの作業フォルダーのファイルを閲覧・編集します。"
  }
};

// locales/ko.json
var ko_default = {
  widget: {
    title: "파일",
    description: "프로젝트 작업 폴더의 파일을 탐색하고 편집합니다."
  }
};

// locales/nl.json
var nl_default = {
  widget: {
    title: "Bestanden",
    description: "De bestanden van de werkmap van het project doorbladeren en bewerken."
  }
};

// locales/pl.json
var pl_default = {
  widget: {
    title: "Pliki",
    description: "Przeglądaj i edytuj pliki folderu roboczego projektu."
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  widget: {
    title: "Arquivos",
    description: "Navegue e edite os arquivos da pasta de trabalho do projeto."
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  widget: {
    title: "文件",
    description: "浏览和编辑项目工作目录中的文件。"
  }
};

// src/strings.ts
var t = createTranslator({ de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default });

// src/client.tsx
var PICTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z"/><path d="M14 3.5V8h4.5"/><path d="M9 12.5h6M9 16h4"/></svg>';
function FilesCard() {
  const chat = useChatProject();
  return chat && /* @__PURE__ */ createElement(AgentFiles, { agentId: chat.agentId });
}
function apply(ctx) {
  ctx.effect(() => whileZoneVisible("chat.panel.files", () => ctx.slots.register({
    slot: "chat.left.widget",
    key: "Files",
    widget: {
      title: t("widget.title"),
      description: t("widget.description"),
      icon: PICTO,
      // The places a person gave the card while it was a module, then part of others.
      formerIds: ["plugin:@timon/files-widget:Files", "plugin:@timon/kanban-code:Files", "plugin:@timon/agents:Files"]
    }
  }, FilesCard)));
}
export {
  apply
};
