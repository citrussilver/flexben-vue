<script setup>
import { reactive } from 'vue'
import GuestLayout from '@/layouts/GuestLayout.vue'
import InputLabel from '@/components/InputLabel.vue'
import Checkbox from '@/components/Checkbox.vue'
import TextInput from '@/components/TextInput.vue'
import SubmitButton from '@/components/Buttons/SubmitButton.vue'

const form = reactive({
  full_name: '',
  email: '',
  role_id: 0,
  password: '',
  password_confirmation: '',
  captcha_token: '',
  errors: {
    full_name: '',
    email: '',
  },
})
</script>

<template>
  <GuestLayout>
    <form @submit.prevent="submit">
      <div>
        <InputLabel for="full_name" value="Full Name" />

        <TextInput
          id="full_name"
          type="text"
          class="mt-1 block w-full"
          v-model="form.full_name"
          required
          autofocus
          autocomplete="name"
        />

        <InputError class="mt-2" :message="form.errors.full_name" />
      </div>

      <div class="mt-4">
        <InputLabel for="email" value="Email" />

        <TextInput
          id="email"
          type="email"
          class="mt-1 block w-full"
          v-model="form.email"
          required
          autocomplete="username"
        />

        <InputError class="mt-2" :message="form.errors.email" />
      </div>

      <div class="mt-4">
        <InputLabel for="role_id" value="Role" />
        <select
          name="role_id"
          v-model="form.role_id"
          id="role_id"
          class="shadow-xs border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-600 focus:border-blue-600 block w-full p-2.5 dark:bg-gray-800 dark:text-gray-100"
        >
          <option value="-1" disabled>-- Select a role --</option>
          <option v-for="role in roles" :key="role.id" :value="role.id">
            {{ role.name }}
          </option>
        </select>
      </div>

      <div class="mt-4">
        <InputLabel for="password" value="Password" />

        <TextInput
          id="password"
          type="password"
          class="mt-1 block w-full"
          v-model="form.password"
          required
          autocomplete="new-password"
        />

        <InputError class="mt-2" :message="form.errors.password" />
      </div>

      <div class="mt-4">
        <InputLabel for="password_confirmation" value="Confirm Password" />

        <TextInput
          id="password_confirmation"
          type="password"
          class="mt-1 block w-full"
          v-model="form.password_confirmation"
          required
          autocomplete="new-password"
        />

        <InputError class="mt-2" :message="form.errors.password_confirmation" />
      </div>

      <div class="mt-4 flex items-center justify-end">
        <SubmitButton class="ms-4"> Register </SubmitButton>
      </div>
    </form>
  </GuestLayout>
</template>
