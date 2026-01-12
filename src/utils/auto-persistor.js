export function autoPersistor(context) {
  // Get the store's unique ID (e.g., 'sysStore', 'userStore')
  const storeId = context.store.$id

  // Get any previously saved state from sessionStorage
  const savedState = sessionStorage.getItem(storeId)

  // If there is a saved state, update the store with it
  if (savedState) {
    context.store.$patch(JSON.parse(savedState))
  }

  // Subscribe to any future state changes in the store
  context.store.$subscribe((mutation, state) => {
    // Save the entire new state to sessionStorage, using the store's ID as the key.
    sessionStorage.setItem(storeId, JSON.stringify(state))
  })
}
