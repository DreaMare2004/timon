// src/project-todo-realtime.ts
function subscribeProjectTodoChanges(realtime, reload) {
  let timer;
  const unsubscribe = realtime.subscribe("project-todo.changed", () => {
    clearTimeout(timer);
    timer = setTimeout(reload, 150);
  });
  return () => {
    unsubscribe();
    clearTimeout(timer);
  };
}

export {
  subscribeProjectTodoChanges
};
