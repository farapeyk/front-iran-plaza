#!/usr/bin/env bash
set -Eeuo pipefail

if (( $# != 5 )); then
  echo 'Usage: upload-release.sh <archive> <frontend|frontend-deps|backend|backend-deps> <full-sha> <ssh-target> <port>' >&2
  exit 64
fi

archive=$1
component=$2
revision=$3
target=$4
port=$5
[[ -f "$archive" && ( "$component" == frontend || "$component" == frontend-deps || "$component" == backend || "$component" == backend-deps ) ]] || exit 64
[[ "$revision" =~ ^[0-9a-f]{40}$ && "$port" =~ ^[0-9]{1,5}$ ]] || exit 64
[[ "$target" =~ ^[a-zA-Z0-9_.-]+@[a-zA-Z0-9_.:-]+$ ]] || exit 64
[[ "$component" != *-deps || "${UPLOAD_ONLY:-}" == 1 ]] || exit 64

archive_bytes=$(stat -c '%s' "$archive")
(( archive_bytes > 0 && archive_bytes <= 512 * 1024 * 1024 )) || exit 64
archive_checksum=$(sha256sum "$archive" | cut -d ' ' -f 1)
chunk_size=$((4 * 1024 * 1024))
chunk_count=$(((archive_bytes + chunk_size - 1) / chunk_size))
ssh_options=(
  -i "$HOME/.ssh/id_ed25519"
  -o BatchMode=yes
  -o IdentitiesOnly=yes
  -o StrictHostKeyChecking=yes
  -o ConnectTimeout=20
  -o ServerAliveInterval=15
  -o ServerAliveCountMax=4
)

delay=2
uploaded=false
for ((attempt = 1; attempt <= 10; attempt++)); do
  echo "$component: upload pass $attempt/10 ($archive_bytes bytes)"
  if ! status=$(timeout --foreground 2m ssh "${ssh_options[@]}" -p "$port" "$target" \
      "upload-status $component $revision $archive_bytes $chunk_size $archive_checksum"); then
    echo "$component: upload status failed" >&2
  elif [[ "$status" == complete ]]; then
    uploaded=true
    break
  elif [[ "$status" =~ ^[0-9]+$ ]] && (( status <= chunk_count )); then
    pass_complete=true
    for ((index = status; index < chunk_count; index++)); do
      offset=$((index * chunk_size))
      chunk_bytes=$((archive_bytes - offset))
      (( chunk_bytes <= chunk_size )) || chunk_bytes=$chunk_size
      chunk_file=$(mktemp)
      dd if="$archive" of="$chunk_file" bs=4M skip="$offset" count="$chunk_bytes" \
        iflag=skip_bytes,count_bytes status=none
      chunk_checksum=$(sha256sum "$chunk_file" | cut -d ' ' -f 1)
      echo "$component: chunk $((index + 1))/$chunk_count, pass $attempt"
      if timeout --foreground 3m ssh "${ssh_options[@]}" -p "$port" "$target" \
          "upload-chunk $component $revision $index $archive_bytes $chunk_size $archive_checksum $chunk_checksum" \
          <"$chunk_file"; then
        rm -f -- "$chunk_file"
      else
        rm -f -- "$chunk_file"
        pass_complete=false
        break
      fi
    done
    if [[ "$pass_complete" == true ]] && timeout --foreground 5m ssh "${ssh_options[@]}" -p "$port" "$target" \
        "upload-finalize $component $revision $archive_bytes $chunk_size $archive_checksum"; then
      uploaded=true
      break
    fi
  else
    echo "$component: invalid upload status: $status" >&2
    exit 1
  fi
  if (( attempt < 10 )); then
    sleep "$delay"
    if (( delay < 60 )); then delay=$((delay * 2)); fi
    if (( delay > 60 )); then delay=60; fi
  fi
done

[[ "$uploaded" == true ]] || { echo "$component: upload failed after 10 passes" >&2; exit 1; }
if [[ "${UPLOAD_ONLY:-}" != 1 ]]; then
  timeout --foreground 60m ssh "${ssh_options[@]}" -p "$port" "$target" "deploy $component $revision"
fi
