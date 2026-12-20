import api from './lib/ext';

api.action.onClicked.addListener((tab) => {
  if (tab.id !== undefined) void api.tabs.sendMessage(tab.id, { type: 'divine-forge:toggle' }).catch(() => {});
});
