import { type App, ButtonComponent, Modal } from "obsidian";
import { getDirection, t } from "../languages";

export type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
};

export function confirmAction(
  app: App,
  opts: ConfirmOptions,
): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const modal = new ConfirmModal(app, opts, finish);
    modal.open();
  });
}

class ConfirmModal extends Modal {
  constructor(
    app: App,
    private readonly opts: ConfirmOptions,
    private readonly onResult: (confirmed: boolean) => void,
  ) {
    super(app);
  }

  onOpen(): void {
    const dir = getDirection();
    this.modalEl.dir = dir;
    this.contentEl.dir = dir;
    this.contentEl.addClass("pt-modal", "pt-confirm-modal");
    this.setTitle(this.opts.title);

    this.contentEl.createEl("p", {
      cls: "pt-modal__message",
      text: this.opts.message,
    });

    const actions = this.contentEl.createDiv({ cls: "pt-modal__actions" });
    new ButtonComponent(actions)
      .setButtonText(this.opts.cancelLabel ?? t("modal.cancel"))
      .onClick(() => {
        this.onResult(false);
        this.close();
      });

    const confirm = new ButtonComponent(actions).setButtonText(
      this.opts.confirmLabel ?? t("modal.confirm"),
    );
    if (this.opts.danger) confirm.setDestructive().setCta();
    else confirm.setCta();
    confirm.onClick(() => {
      this.onResult(true);
      this.close();
    });
    confirm.buttonEl.focus();
  }

  onClose(): void {
    this.onResult(false);
    this.contentEl.empty();
  }
}
