import api from './api.js'

const apiPath = import.meta.env.VITE_API_PATH

export const getDependentTypeAPI = () => {
  return api.get(`${apiPath}/dependent-types`)
}
