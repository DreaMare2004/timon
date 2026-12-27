// src/client.tsx
import { whileModuleOff } from "@timon/system";
function apply(ctx) {
  whileModuleOff(ctx, "@timon/triggers", (held) => {
    held.effect(() => {
      const leaves = [];
      let gone = false;
      void import("/api/ui/plugin-bundles/routines/client-stand-in-YYNRKPZ7.js").then(({ standIn }) => {
        if (gone) return;
        standIn({ ...held, effect: (setup) => {
          const leave = setup();
          if (leave) leaves.push(leave);
        } });
      }).catch((err) => {
        if (!gone) console.warn("The routines page could not be loaded", err);
      });
      return () => {
        gone = true;
        for (const leave of leaves.splice(0).reverse()) leave();
      };
    });
  });
}
export {
  apply
};
