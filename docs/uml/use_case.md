# Use Case Diagram — EventTracker

```plantuml
@startuml
title EventTracker — Use Case Diagram
left to right direction

actor "Student (Participant)" as Student
actor "Club Officer (Organizer)" as Officer
actor "Admin (read-only)" as Admin
actor "Open-Meteo API" as Weather

rectangle "EventTracker" {
  usecase "Register / Login (JWT)" as UC1
  usecase "Browse events & filter by club" as UC2
  usecase "View outdoor weather forecast" as UC3
  usecase "Reserve free ticket (1 per event)" as UC4
  usecase "View my QR ticket" as UC5
  usecase "Create event & categories/quotas" as UC6
  usecase "View event attendee list" as UC7
  usecase "Scan & validate QR ticket" as UC8
  usecase "View club participation dashboard" as UC9
  usecase "View all-clubs admin dashboard" as UC10
  usecase "View per-event participation counts" as UC11
}

Student --> UC1
Student --> UC2
Student --> UC3
Student --> UC4
Student --> UC5

Officer --> UC1
Officer --> UC2
Officer --> UC6
Officer --> UC7
Officer --> UC8
Officer --> UC9
Officer --> UC11

Admin --> UC1
Admin --> UC2
Admin --> UC10
Admin --> UC11

UC3 ..> Weather : HTTPS forecast request
@enduml
```
