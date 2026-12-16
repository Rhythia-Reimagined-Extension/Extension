// RhythiaX runtime boundary for extension-context messaging.
var RhythiaX = RhythiaX || {};

(function () {
  const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

  function callChrome(method, context, args) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = (callback, value) => {
        if (settled) return;
        settled = true;
        callback(value);
      };
      const callback = response => {
        const error = browserAPI.runtime.lastError || chrome.runtime.lastError;
        if (error) finish(reject, new Error(error.message));
        else finish(resolve, response);
      };
      try {
        const result = method.apply(context, [...args, callback]);
        if (result && typeof result.then === 'function') result.then(value => finish(resolve, value), error => finish(reject, error));
      } catch (error) {
        finish(reject, error);
      }
    });
  }

  RhythiaX.RuntimeBridge = {
    sendMessage(message) {
      return callChrome(browserAPI.runtime.sendMessage, browserAPI.runtime, [message]);
    },
  };
})();
