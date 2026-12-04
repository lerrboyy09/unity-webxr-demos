using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.XR.Interaction.Toolkit;

namespace QuestRoom.Interaction
{
    /// <summary>
    /// Teleport ray: aktif HANYA saat tombol squeeze (grip) ditekan.
    /// Teleportasi sendiri ditangani komponen TeleportationArea di lantai
    /// + TeleportationProvider (perilaku bawaan XR Interaction Toolkit) —
    /// script ini hanya mengatur kapan ray teleport aktif, supaya tidak
    /// bentrok dengan ray grab / ray UI yang dipakai bersamaan.
    ///
    /// Setup yang dibutuhkan (lihat Assets/Scenes/SCENE-SETUP.md):
    /// - Lantai punya komponen TeleportationArea.
    /// - TeleportationProvider ada di scene (biasanya di XR Origin).
    /// - Ray interactor ini memakai Interaction Layer yang sama dengan
    ///   TeleportationArea, dan berbeda dari ray grab/UI.
    /// </summary>
    public sealed class TeleportController : MonoBehaviour
    {
        [Header("References")]
        [SerializeField] private XRRayInteractor teleportRayInteractor;
        [SerializeField] private InputActionReference squeezeAction;

        [Header("Settings")]
        [Tooltip("Layer yang boleh di-raycast ray teleport (biasanya layer Teleport).")]
        [SerializeField] private LayerMask teleportLayers = ~0;

        private void Awake()
        {
            if (teleportRayInteractor == null)
                Debug.LogError("[TeleportController] Teleport Ray Interactor belum di-assign.", this);
            if (squeezeAction == null)
                Debug.LogError("[TeleportController] Squeeze InputActionReference belum di-assign.", this);
        }

        private void OnEnable()
        {
            if (squeezeAction != null)
            {
                squeezeAction.action.performed += OnSqueezePerformed;
                squeezeAction.action.canceled += OnSqueezeCanceled;
            }
            SetTeleportRay(false);
        }

        private void OnDisable()
        {
            if (squeezeAction != null)
            {
                squeezeAction.action.performed -= OnSqueezePerformed;
                squeezeAction.action.canceled -= OnSqueezeCanceled;
            }
            SetTeleportRay(false);
        }

        private void OnSqueezePerformed(InputAction.CallbackContext ctx) => SetTeleportRay(true);
        private void OnSqueezeCanceled(InputAction.CallbackContext ctx) => SetTeleportRay(false);

        private void SetTeleportRay(bool active)
        {
            if (teleportRayInteractor == null) return;
            teleportRayInteractor.enabled = active;
            teleportRayInteractor.raycastMask = teleportLayers;
        }
    }
}
