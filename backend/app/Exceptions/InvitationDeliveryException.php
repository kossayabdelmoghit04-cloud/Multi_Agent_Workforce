<?php

namespace App\Exceptions;

use RuntimeException;

class InvitationDeliveryException extends RuntimeException
{
    // The original delivery exception is retained only as the exception cause.
}
