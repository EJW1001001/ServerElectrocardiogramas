<template>
  <Transition name="modal">
    <div v-if="show" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <!-- Backdrop -->
      <div @click="$emit('cancel')" class="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"></div>

      <!-- Card container -->
      <div class="relative w-full max-w-md glass-panel rounded-xl shadow-2xl p-6 overflow-hidden border border-slate-700/50">
        <!-- Close icon button -->
        <button @click="$emit('cancel')" class="absolute top-4 right-4 text-slate-400 hover:text-slate-200 transition-colors">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <!-- Warning icon -->
        <div class="flex items-center gap-4 mb-4">
          <div class="flex-shrink-0 flex items-center justify-center w-12 h-12 rounded-full bg-rose-950 border border-rose-500/30 text-rose-500">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </div>
          <div>
            <h3 class="text-lg font-semibold text-slate-100 font-display">Confirmar Acción</h3>
            <p class="text-sm text-slate-400 mt-0.5">Esta acción no se puede deshacer.</p>
          </div>
        </div>

        <!-- Body text -->
        <p class="text-slate-300 text-sm mb-6 leading-relaxed">
          {{ message }}
        </p>

        <!-- Action buttons -->
        <div class="flex justify-end gap-3">
          <button
            @click="$emit('cancel')"
            class="px-4 py-2 text-sm font-medium text-slate-400 hover:text-slate-200 bg-slate-800 hover:bg-slate-700/80 rounded-lg border border-slate-700/30 transition-colors"
          >
            Cancelar
          </button>
          <button
            @click="$emit('confirm')"
            class="px-4 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-500 active:bg-rose-700 rounded-lg shadow-md shadow-rose-950/20 hover:shadow-rose-500/25 transition-all"
          >
            Eliminar
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script>
export default {
  name: 'ConfirmDialog',
  props: {
    show: {
      type: Boolean,
      required: true
    },
    message: {
      type: String,
      default: '¿Estás seguro de que deseas eliminar este archivo?'
    }
  },
  emits: ['confirm', 'cancel']
};
</script>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.modal-enter-from {
  opacity: 0;
}
.modal-enter-from .glass-panel {
  transform: scale(0.95);
  opacity: 0;
}

.modal-leave-to {
  opacity: 0;
}
.modal-leave-to .glass-panel {
  transform: scale(0.95);
  opacity: 0;
}
</style>
